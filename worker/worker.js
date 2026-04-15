// Cloudflare Worker: receives form data, sends to Formspree + creates Notion page
// Deploy: https://workers.cloudflare.com
// Environment variables needed: NOTION_API_KEY, NOTION_DATABASE_ID, FORMSPREE_URL

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }

    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405, headers: CORS_HEADERS });
    }

    try {
      const formData = await request.formData();
      const data = Object.fromEntries(formData.entries());

      // 1. Send to Formspree (email)
      const formspreePromise = fetch(env.FORMSPREE_URL, {
        method: 'POST',
        body: formData,
        headers: { 'Accept': 'application/json' },
      });

      // 2. Create Notion page
      const groupSizeMap = {
        'up-to-7': 'עד 7',
        '8-14': '8-14',
        '15-20': '15-20',
        'not-sure': 'לא ידוע',
      };

      const notionBody = {
        parent: { database_id: env.NOTION_DATABASE_ID },
        properties: {
          'חברה': { title: [{ text: { content: data.company || '' } }] },
          'שם מלא': { rich_text: [{ text: { content: data.fullName || '' } }] },
          'תפקיד': { rich_text: [{ text: { content: data.jobTitle || '' } }] },
          'אימייל': { email: data.email || null },
          'טלפון': { phone_number: data.phone || null },
          'פרטים נוספים': { rich_text: [{ text: { content: data.message || '' } }] },
        },
      };

      const groupSize = groupSizeMap[data.groupSize];
      if (groupSize) {
        notionBody.properties['גודל קבוצה'] = { select: { name: groupSize } };
      }

      const notionPromise = fetch('https://api.notion.com/v1/pages', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.NOTION_API_KEY}`,
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(notionBody),
      });

      // Run both in parallel
      const [formspreeRes, notionRes] = await Promise.all([formspreePromise, notionPromise]);

      const success = formspreeRes.ok && notionRes.ok;

      return new Response(
        JSON.stringify({ ok: success }),
        {
          status: success ? 200 : 500,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        }
      );
    } catch (err) {
      return new Response(
        JSON.stringify({ ok: false, error: err.message }),
        { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }
  },
};
