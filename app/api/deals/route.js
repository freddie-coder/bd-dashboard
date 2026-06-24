export async function GET() {
  const token = process.env.HUBSPOT_API_KEY;

  if (!token) {
    return Response.json({ error: 'Missing HUBSPOT_API_KEY' }, { status: 500 });
  }

  const FY_START = '2026-06-01';
  const FY_END = '2027-05-31';

  try {
    // Fetch all deals with relevant properties
    let allDeals = [];
    let after = undefined;

    while (true) {
      const body = {
        filterGroups: [
          {
            filters: [
              { propertyName: 'closedate', operator: 'GTE', value: new Date(FY_START).getTime().toString() },
              { propertyName: 'closedate', operator: 'LTE', value: new Date(FY_END).getTime().toString() },
            ],
          },
        ],
        properties: ['dealname', 'amount', 'dealstage', 'dealtype', 'closedate', 'hs_deal_stage_probability'],
        limit: 100,
        ...(after ? { after } : {}),
      };

      const res = await fetch('https://api.hubapi.com/crm/v3/objects/deals/search', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.text();
        return Response.json({ error: err }, { status: res.status });
      }

      const data = await res.json();
      allDeals = allDeals.concat(data.results || []);

      if (data.paging?.next?.after) {
        after = data.paging.next.after;
      } else {
        break;
      }
    }

    return Response.json({ deals: allDeals }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
