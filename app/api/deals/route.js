export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const token = process.env.HUBSPOT_API_KEY;
  if (!token) return Response.json({ error: 'Missing HUBSPOT_API_KEY' }, { status: 500 });

  try {
    let allDeals = [];
    let after = undefined;

    while (true) {
      const body = {
        filterGroups: [{
          filters: [
            { propertyName: 'dealtype', operator: 'EQ', value: 'newbusiness' },
            { propertyName: 'closedate', operator: 'GTE', value: new Date('2026-06-01').getTime().toString() },
            { propertyName: 'closedate', operator: 'LTE', value: new Date('2027-05-31').getTime().toString() },
          ],
        }],
        properties: ['dealname', 'amount', 'dealstage', 'dealtype', 'closedate'],
        limit: 100,
        ...(after ? { after } : {}),
      };

      const res = await fetch('https://api.hubapi.com/crm/v3/objects/deals/search', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
      });

      if (!res.ok) return Response.json({ error: await res.text() }, { status: res.status });

      const data = await res.json();
      allDeals = allDeals.concat(data.results || []);
      if (data.paging?.next?.after) { after = data.paging.next.after; } else { break; }
    }

    return Response.json({ deals: allDeals }, { 
      headers: { 
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        'Pragma': 'no-cache'
      } 
    });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
