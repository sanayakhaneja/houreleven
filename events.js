// Events and organizations by city. Events drop off by themselves once their day has passed.
// [date, start, end, title, host, place, link]. Only events seen on the host's own page or calendar. Checked 2026-12-31.
window.HE = window.HE || {};
(() => {
  const EJ = 'https://www.nyc.gov/content/climate/pages/environmental-justice', EJE = 'https://ejallin.nyc/events', BR = 'https://www.eventbrite.com/o/big-reuse-20004425576', LES = 'https://www.lesecologycenter.org/calendar/', LACW = 'https://laclimateweek.com/events/calendar/', FUF = 'https://www.friendsoftheurbanforest.org/volunteer-opportunities', OB = 'https://www.parksconservancy.org/programs/ocean-beach-clean-ups';
  const hearing = (d, b, p) => [d, '18:00', '20:00', 'Public hearing on NYC’s first Environmental Justice Plan', 'EJNYC', p + ', ' + b, EJ];
  HE.events = {
    nyc: [
      hearing('2027-01-04', 'Staten Island', 'College of Staten Island'),
      ['2027-01-07', '13:00', '', 'Gowanus Reuse Center volunteer day', 'Big Reuse', 'Gowanus, Brooklyn', BR],
      ['2027-01-09', '10:00', '13:00', 'Community composting at the Urban Farm', 'Big Reuse', 'Randall’s Island, Manhattan', BR],
      ['2027-01-09', '', '', 'Have your say on the Environmental Justice Plan', 'WE ACT for Environmental Justice', 'Manhattan', EJE],
      ['2027-01-10', '10:00', '14:00', 'Electronics recycling', 'Lower East Side Ecology Center', 'Union Square North Plaza', LES],
      ['2027-01-12', '10:00', '', 'Salt Lot composting', 'Big Reuse', '22 2nd Ave, Brooklyn', BR],
      hearing('2027-01-12', 'Manhattan', 'City College'),
      ['2027-01-14', '', '', 'Have your say on the Environmental Justice Plan', 'Bronx is Blooming', 'The Bronx', EJE],
      ['2027-01-16', '10:00', '13:00', 'Clean City Workshop, with free cleanup tools', 'Sanitation Foundation', 'District 38, Brooklyn', 'https://www.sanitationfoundation.org/upcoming-events'],
      ['2027-01-18', '12:00', '', 'Street tree care in Flatbush', 'Big Reuse', '1437 Flatbush Ave, Brooklyn', BR],
      hearing('2027-01-21', 'Brooklyn', 'Brooklyn College'),
      ['2027-01-23', '10:00', '14:00', 'Electronics recycling', 'Lower East Side Ecology Center', 'Rosemary’s Playground, Ridgewood', LES],
      hearing('2027-01-27', 'Queens', 'York College'),
      hearing('2027-02-01', 'The Bronx', 'Hostos Community College'),
      ['2027-02-04', '18:00', '20:00', 'Public hearing on the Environmental Justice Plan', 'EJNYC', 'Online', EJ],
      ['2027-02-06', '', '', 'Have your say on the Environmental Justice Plan', 'Bronx River Alliance', 'The Bronx', EJE],
      ['2027-02-20', '', '', 'Have your say on the Environmental Justice Plan', 'Brooklyn Level Up', 'Brooklyn', EJE],
      ['2027-03-14', '', '', 'Have your say on the Environmental Justice Plan', 'BK Rot', 'Brooklyn', EJE],
    ],
    la: [
      ['2027-01-09', '09:00', '11:00', 'Wellness class at the Urban Orchard', 'Friends of the LA River', 'Urban Orchard', 'https://folar.org/'],
      ['2027-01-12', '09:00', '', 'Altadena Compost Hub volunteer day', 'LA Compost', 'Bob Lucas Memorial Library, Altadena', 'https://la2050.org/blog/showing-up-for-la-the-2026-holiday-volunteer-guide'],
      ['2027-01-13', '18:00', '21:00', 'Climate After Hours', 'LA Climate Week', 'Los Angeles, venue to come', LACW],
      ['2027-01-16', '10:00', '12:00', 'Nothin’ But Sand beach cleanup', 'Heal the Bay', 'Check the beach when you sign up', 'https://healthebay.org/events/'],
      ['2027-01-23', '08:00', '11:00', 'Habitat Restoration Day', 'Friends of the LA River', 'Sepulveda Basin Wildlife Reserve', 'https://folar.org/'],
      ['2027-01-27', '17:00', '18:00', 'LA Climate Week happy hour', 'LA Climate Week', 'Online', LACW],
      ['2027-02-10', '18:00', '21:00', 'Climate After Hours', 'LA Climate Week', 'Los Angeles, venue to come', LACW],
      ['2027-04-02', '', '', 'LA Climate Week, April 2 to 12', 'LA Climate Week', 'All over LA County', 'https://laclimateweek.com/'],
    ],
    sf: [
      ['2027-01-02', '10:00', '13:00', 'Ocean Beach cleanup', 'Golden Gate National Parks Conservancy', 'Ocean Beach', OB],
      ['2027-01-08', '', '', 'Fillmore tree care', 'Friends of the Urban Forest', 'Fillmore', FUF],
      ['2027-01-22', '', '', 'Tu Bishvat tree planting', 'Friends of the Urban Forest', 'Richmond', FUF],
      ['2027-01-30', '', '', 'North Beach tree planting', 'Friends of the Urban Forest', 'North Beach', FUF],
      ['2027-01-30', '10:00', '15:00', 'Garden workday, every Wednesday & Saturday', 'Garden for the Environment', '1590 7th Ave', 'https://www.gardenfortheenvironment.org/volunteer'],
      ['2027-02-06', '10:00', '13:00', 'Ocean Beach cleanup', 'Golden Gate National Parks Conservancy', 'Ocean Beach', OB],
      ['2027-02-20', '', '', 'SOMA tree planting', 'Friends of the Urban Forest', 'SOMA', FUF],
      ['2027-03-06', '', '', 'Arbor Day tree planting', 'Friends of the Urban Forest', 'Bayview', FUF],
    ],
  };
  // [name, what you can do there, link]
  HE.orgs = {
    nyc: [
      ['EJNYC, the Mayor’s Office of Climate & Environmental Justice', 'Speak up on the city’s first Environmental Justice Plan', EJ],
      ['Sanitation Foundation', 'Join a cleanup or adopt a spot near you', 'https://www.sanitationfoundation.org/upcoming-events'],
      ['GrowNYC', 'Help out at farmers markets & community gardens', 'https://grownyc.org/take-action/'],
      ['Lower East Side Ecology Center', 'Compost, recycle electronics & take a workshop', LES],
      ['WE ACT for Environmental Justice', 'Organize for clean air, energy & housing uptown', 'https://www.weact.org/'],
      ['Big Reuse', 'Turn compost & look after street trees', BR],
      ['Billion Oyster Project', 'Sort shells & build reefs on Governors Island', 'https://www.billionoysterproject.org/volunteering'],
      ['ILSR Composting for Community', 'Learn to run a compost site in your neighborhood', 'https://ilsr.org/composting/'],
    ],
    la: [
      ['Climate Emergency Mobilization Office', 'LA’s city office for climate & frontline communities', 'https://www.climate4la.org/what-we-do/'],
      ['Heal the Bay', 'Clean a beach & speak up for clean water', 'https://healthebay.org/take-part/'],
      ['Friends of the LA River', 'Restore habitat along the river', 'https://folar.org/get-involved'],
      ['LA Compost', 'Turn food scraps into soil with your neighbors', 'https://www.mobilize.us/lacompost/event/547699/'],
      ['TreePeople', 'Plant & care for trees', 'https://treepeople.org/events/'],
      ['LA Climate Week', 'Find climate events all over the county', 'https://laclimateweek.com/'],
    ],
    sf: [
      ['San Francisco Environment Department', 'The city’s own cleanups, plantings & workshops', 'https://www.sfenvironment.org/events'],
      ['Friends of the Urban Forest', 'Plant & look after street trees', FUF],
      ['Golden Gate National Parks Conservancy', 'Restore habitat & clean beaches', OB],
      ['Garden for the Environment', 'Learn to compost & grow food', 'https://www.gardenfortheenvironment.org/volunteer'],
    ],
  };
})();
