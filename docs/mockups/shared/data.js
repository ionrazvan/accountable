// Made-up data shared by every mockup. "Today" is 18 Dec 2026.
const TODAY = '2026-12-18';
const STAGES = [
  { name: 'New', color: '#06D6A0' },
  { name: 'Qualified', color: '#FFC145' },
  { name: 'Proposal', color: '#F78C6B' },
  { name: 'Negotiation', color: '#118AB2' },
  { name: 'Won', color: '#073B4C' },
  { name: 'Lost', color: '#CDD8DB' },
];
const deal = (stage, name, org, value, prob, close) => ({ stage, name, org, value, prob, close });
const DEALS = [
  deal('New', 'Warehouse shelving refit', 'Northwind Foods', 18000, 5, '2027-01-29'),
  deal('New', 'Fleet tracking trial', 'Calder Logistics', 24000, 5, '2027-02-12'),
  deal('New', 'Clinic booking system', 'Fernhill Dental', 22000, 5, '2027-02-26'),
  deal('New', 'Website rebuild', 'Bramble & Co', 9500, 5, '2027-02-05'),
  deal('New', 'Staff training days', 'Orchard Hotels', 16000, 5, '2027-02-19'),
  deal('New', 'Office coffee contract', 'Halden Architects', 6500, 5, '2027-01-22'),
  deal('Qualified', 'Kitchen refit', 'Orchard Hotels', 42000, 15, '2027-01-29'),
  deal('Qualified', 'Packaging redesign', 'Tern & Tide', 14500, 15, '2026-12-12'),
  deal('Qualified', 'Solar panel survey', 'Greyfriars School', 31000, 15, '2027-01-15'),
  deal('Qualified', 'Annual support plan', 'Kestrel Engineering', 27500, 15, '2027-01-20'),
  deal('Qualified', 'Safety audit', 'Dunmore Steel', 15000, 15, '2027-01-22'),
  deal('Qualified', 'Point of sale upgrade', 'Marlow Books', 8000, 15, '2027-01-08'),
  deal('Proposal', 'Delivery van lease', 'Calder Logistics', 46500, 30, '2027-01-08'),
  deal('Proposal', 'Payroll setup', 'Bramble & Co', 12500, 30, '2026-12-10'),
  deal('Proposal', 'Showroom lighting', 'Lumen Interiors', 38000, 30, '2027-01-14'),
  deal('Proposal', 'Cold storage unit', 'Northwind Foods', 38000, 30, '2027-01-21'),
  deal('Proposal', 'Garden maintenance', 'Halden Architects', 17000, 30, '2026-12-22'),
  deal('Negotiation', 'Machine servicing', 'Kestrel Engineering', 34000, 70, '2026-12-23'),
  deal('Negotiation', 'Loyalty app', 'Marlow Books', 22500, 50, '2026-12-15'),
  deal('Negotiation', 'Steel framing order', 'Dunmore Steel', 28000, 50, '2027-01-06'),
  deal('Negotiation', 'Reception redesign', 'Fernhill Dental', 19500, 50, '2026-12-30'),
  deal('Won', 'Conference fit-out', 'Orchard Hotels', 28400, 100, '2026-12-17'),
  deal('Won', 'Loading bay doors', 'Calder Logistics', 22000, 100, '2026-12-09'),
  deal('Won', 'Window displays', 'Marlow Books', 11000, 100, '2026-12-03'),
  deal('Won', 'Studio extension', 'Halden Architects', 21600, 100, '2026-11-20'),
  deal('Won', 'Label printing', 'Northwind Foods', 12000, 100, '2026-11-06'),
  deal('Won', 'Crane inspection', 'Dunmore Steel', 18500, 100, '2026-10-27'),
  deal('Won', 'Science lab benches', 'Greyfriars School', 15000, 100, '2026-10-15'),
  deal('Won', 'Brand photography', 'Tern & Tide', 8800, 100, '2026-10-02'),
  deal('Won', 'Patient chairs', 'Fernhill Dental', 12500, 100, '2026-09-24'),
  deal('Lost', 'Van wraps', 'Calder Logistics', 7200, 0, '2026-12-02'),
  deal('Lost', 'Intranet refresh', 'Greyfriars School', 11000, 0, '2026-11-12'),
  deal('Lost', 'Stock system', 'Tern & Tide', 19000, 0, '2026-10-08'),
];
// Won deals per month: [month, revenue, deals]
const MONTHS = [
  ['Jan', 21500, 2], ['Feb', 9800, 1], ['Mar', 27200, 2], ['Apr', 24600, 2], ['May', 38900, 3], ['Jun', 31400, 2],
  ['Jul', 14200, 1], ['Aug', 26800, 2], ['Sep', 37500, 3], ['Oct', 42300, 3], ['Nov', 33600, 2], ['Dec', 61400, 3],
];
const FOLLOW_UPS = [
  ['Send revised payroll quote', 'Bramble & Co, Payroll setup', '2026-12-14'],
  ['Confirm new launch date', 'Marlow Books, Loyalty app', '2026-12-16'],
  ['Ask for packaging samples', 'Tern & Tide, Packaging redesign', '2026-12-17'],
  ['Call about contract terms', 'Priya Nair, Kestrel Engineering', '2026-12-18'],
  ['Share planting schedule', 'Halden Architects, Garden maintenance', '2026-12-21'],
  ['Book site visit', 'Dunmore Steel, Steel framing order', '2026-12-22'],
  ['Send lease comparison', 'Calder Logistics, Delivery van lease', '2027-01-04'],
  ['Check budget approval', 'Tom Okafor, Greyfriars School', '2027-01-05'],
];
const FOLLOW_UPS_TOTAL = 11;
// [type, description, contact or deal, when]
const ACTIVITY = [
  ['call', 'Agreed servicing scope, contract to follow', 'Machine servicing', 'Today, 10:40'],
  ['stage', 'Moved from Negotiation to Won', 'Conference fit-out', 'Yesterday, 16:15'],
  ['email', 'Sent signed order and invoice details', 'Conference fit-out', 'Yesterday, 16:02'],
  ['note', 'Prefers delivery before the school term', 'Tom Okafor', 'Yesterday, 11:20'],
  ['stage', 'Moved from Proposal to Negotiation', 'Steel framing order', '16 Dec 2026'],
  ['call', 'Talked through lighting options', 'Showroom lighting', '16 Dec 2026'],
  ['email', 'Shared cold storage proposal', 'Cold storage unit', '15 Dec 2026'],
  ['stage', 'Moved from Qualified to Proposal', 'Cold storage unit', '15 Dec 2026'],
  ['note', 'Budget is set for the new year', 'Kitchen refit', '14 Dec 2026'],
  ['call', 'First call, wants a trial on five vans', 'Fleet tracking trial', '11 Dec 2026'],
];
