export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const token = process.env.HUBSPOT_API_KEY;

  if (!token) {
    return Response.json({ error: 'Missing HUBSPOT_API_KEY' }, { status: 500 });
  }

  try {
    let allContacts = [];
    let after = undefined;

    while (true) {
      const body = {
        filterGroups: [
          {
            filters: [
              {
                propertyName: 'hs_lead_status',
                operator: 'IN',
                values: ['Long-Term', 'Mid-Term Opportunity', 'Immediate Opportunity'],
              },
            ],
          },
        ],
        properties: ['firstname', 'lastname', 'company', 'hs_lead_status', 'timeline', 'budget'],
        limit: 100,
        ...(after ? { after } : {}),
      };

      const res = await fetch('https://api.hubapi.com/crm/v3/objects/contacts/search', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        cache: 'no-store',
      });

      if (!res.ok) {
        const err = await res.text();
        return Response.json({ error: err }, { status: res.status });
      }

      const data = await res.json();
      allContacts = allContacts.concat(data.results || []);

      if (data.paging?.next?.after) {
        after = data.paging.next.after;
      } else {
        break;
      }
    }

    return Response.json({ contacts: allContacts }, { 
      headers: { 
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        'Pragma': 'no-cache'
      } 
    });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
