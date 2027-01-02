// Local knowledge that no national feed provides: bin rules, alert sign-ups, good news.
// Packs stack: a place gets its country's pack, then its state's, then its own. To add a city, add one entry.
// Every card needs a source link and the date a person or Claude last checked it against that source.
window.HE = window.HE || {};
HE.packs = {
  country: {
    US: {
      influence: { url: 'https://www.usa.gov/elected-officials', src: 'USA.gov: find your elected officials' },
      alerts: { title: 'Get warned before it hits', body: 'Most cities and counties send free emergency texts, but many only reach people who sign up. Search your city or county name with “emergency alerts”.', url: 'https://www.ready.gov/alerts', src: 'Ready.gov', checked: '2026-12-31' },
    },
  },
  state: {
    'US|California': {
      waste: { title: 'Food scraps are not trash here', body: 'California law asks homes to keep food scraps and food-soiled paper out of the trash. Your city or hauler decides which bin they go in.', act: 'Find your city’s food scrap bin', url: 'https://calrecycle.ca.gov/organics/slcp/collection/', src: 'CalRecycle', checked: '2026-12-31' },
    },
  },
  city: [
    {
      id: 'nyc', name: 'New York City', short: 'New York', admin: 'New York', iso: 'US', lat: 40.71, lon: -74.01,
      also: ['new york', 'new york city', 'nyc', 'manhattan', 'brooklyn', 'queens', 'bronx', 'the bronx', 'staten island'],
      counties: ['36005', '36047', '36061', '36081', '36085'], area: 'the five boroughs',
      bins: ['Compost', 'Recycling', 'Trash'],
      waste: { title: 'Composting is the law in all five boroughs', body: 'Food scraps, food-soiled paper and yard waste go out separately, every week, on your recycling day. Fines run from $25 to $300, depending on the building and how many times it has happened.', act: 'Set food scraps out on recycling day', url: 'https://portal.311.nyc.gov/article/?kanumber=KA-02030', src: 'NYC 311', checked: '2026-12-31' },
      alerts: { title: 'Text NOTIFYNYC to 692-692', body: 'Free city alerts for flash floods, heat and air quality. Reply with your ZIP code for local ones. If you live in a basement apartment, join the Basement Alert Group too.', url: 'https://www.nyc.gov/notifynyc', src: 'NYC Emergency Management', checked: '2026-12-31' },
      good: { title: 'Compost collection jumped 68% in a year', body: 'New Yorkers set out about 90,000 tons of food scraps and yard waste in 2025. It is still only 2.4% of household waste, so there is plenty of room to grow.', url: 'https://www.ibo.nyc.gov/assets/ibo/downloads/pdf/environment/2026/2026-april-curbside-composting-current-trends-in-nycs-organics-collection.pdf', src: 'NYC Independent Budget Office, April 2026', checked: '2026-12-31' },
    },
    {
      id: 'la', name: 'Los Angeles', short: 'Los Angeles', admin: 'California', iso: 'US', lat: 34.05, lon: -118.24,
      also: ['los angeles', 'la', 'l.a.'],
      counties: ['06037'], area: 'Los Angeles County',
      bins: ['Green bin', 'Blue bin', 'Black bin'],
      waste: { title: 'Food scraps go in the green bin', body: 'Food scraps and food-soiled paper go in with yard trimmings, and the green bin is collected every week. Leave out bags and utensils marked “compostable”: the city does not want them there.', act: 'Use the green bin for food scraps', url: 'https://sanitation.lacity.gov/programs/organics', src: 'LA Sanitation & Environment', checked: '2026-12-31' },
      alerts: { title: 'Sign up for NotifyLA', body: 'The city uses it for urgent instructions, such as evacuation orders. Register every phone in the house.', url: 'https://emergency.lacity.gov/notifyla', src: 'LA Emergency Management', checked: '2026-12-31' },
      good: { title: 'LA stopped using coal power', body: 'The last coal plant supplying the city went offline in late 2025. A year earlier it still made 11% of LA’s electricity. New units there burn natural gas and are built to take hydrogen; the city’s goal is carbon-free power by 2035.', url: 'https://lacity.gov/news/los-angeles-officially-ends-its-use-coal-power', src: 'City of Los Angeles, December 2025', checked: '2026-12-31' },
    },
    {
      id: 'sf', name: 'San Francisco', short: 'San Francisco', admin: 'California', iso: 'US', lat: 37.77, lon: -122.42,
      also: ['san francisco', 'sf'],
      counties: ['06075'], area: 'San Francisco',
      bins: ['Green bin', 'Blue bin', 'Black bin'],
      waste: { title: 'Three bins, and everyone has to use them', body: 'Green is for food, soiled paper and plants. Blue is for recycling. Black is for trash. The usual mistake is a plastic bag in the green bin: it cannot be composted.', act: 'Keep plastic bags out of the green bin', url: 'https://sfenvironment.org/mandatory-recycling-and-composting-ordinance', src: 'San Francisco Environment Department', checked: '2026-12-31' },
      alerts: { title: 'Text your ZIP code to 888-777', body: 'That signs you up for AlertSF, the city’s official messages about floods, fires, power cuts and earthquakes.', url: 'https://www.sf.gov/sign-up-for-alertsf', src: 'SF Department of Emergency Management', checked: '2026-12-31' },
      good: { title: 'Emissions are 48% below 1990', body: 'The city measured that for 2022, even though its population grew 12% over the same years. The next goal is a 61% cut by 2030.', url: 'https://www.sf.gov/news--san-francisco-announces-greenhouse-gas-emissions-remain-down-48-1990', src: 'City of San Francisco', checked: '2026-12-31' },
    },
    {
      id: 'chi', name: 'Chicago', short: 'Chicago', admin: 'Illinois', iso: 'US', lat: 41.88, lon: -87.63,
      also: ['chicago'], counties: ['17031'], area: 'Cook County',
      waste: { title: 'Drop off food scraps for free', body: 'Any Chicago resident can use the city’s green carts, open every day from 7 AM to 7 PM. Sign up for the site nearest you, collect scraps in any container with a lid, and tip them in.', url: 'https://chicago.gov/city/en/sites/chicago-recycles/home/food-scrap-drop-off.html', src: 'City of Chicago', checked: '2026-12-31' },
    },
    {
      id: 'sea', name: 'Seattle', short: 'Seattle', admin: 'Washington', iso: 'US', lat: 47.61, lon: -122.33,
      also: ['seattle'], counties: ['53033'], area: 'King County',
      bins: ['Food & yard waste', 'Recycling', 'Garbage'],
      waste: { title: 'Food can’t go in the garbage here', body: 'Since 2015, Seattle homes have had to keep food and food-soiled paper out of the garbage. Pizza boxes, napkins and paper towels go in the food and yard waste cart too.', url: 'https://www.seattle.gov/utilities/services/food-and-yard/food-and-yard-waste-at-home', src: 'Seattle Public Utilities', checked: '2026-12-31' },
    },
    {
      id: 'bos', name: 'Boston', short: 'Boston', admin: 'Massachusetts', iso: 'US', lat: 42.36, lon: -71.06,
      also: ['boston'], counties: ['25025'], area: 'Suffolk County',
      waste: { title: 'The city will pick up your food scraps, free', body: 'It’s for buildings with six units or fewer, and new sign-ups may join a waitlist. In a bigger building? Project Oscar bins around the city take food scraps day and night.', url: 'https://www.boston.gov/departments/public-works/curbside-food-waste-collection', src: 'City of Boston', checked: '2026-12-31' },
    },
  ],
};
// Bin quiz: only items whose answer is the same in every city that has a `bins` list (0 compost, 1 recycling, 2 trash).
HE.binItems = [
  ['Banana peel', 0, 'Food scraps become compost.'], ['Greasy pizza box', 0, 'Grease ruins paper recycling, but it composts.'],
  ['Empty soda can', 1, 'Aluminum can be recycled again and again.'], ['Broken mug', 2, 'Ceramic is not bottle glass, so it cannot join the glass.'],
  ['Used paper napkin', 0, 'Soiled paper composts. It is too dirty to recycle.'], ['Empty glass jar', 1, 'Give it a quick rinse first.'],
  ['Chip bag', 2, 'Plastic and foil are fused together, so it cannot be sorted.'], ['Eggshells', 0, 'They break down with the rest of your food scraps.'],
];
// Adapted from the Habit Swap Shop in the first portal.
HE.swaps = [
  ['Cling film', 'a jar you already own', 'Pasta and jam jars hold leftovers, dry goods and freezer soup.'],
  ['Paper towels', 'a washable cloth', 'Keep a small stack where the roll used to sit.'],
  ['Disposable coffee cups', 'a cup that lives in your bag', 'The habit sticks when the cup is already with you.'],
  ['Coffee pods', 'a refillable pod or French press', 'Same coffee, no capsule to throw away.'],
  ['Single-use batteries', 'rechargeables and one charger', 'Label a drawer and rotate them.'],
  ['New furniture', 'solid secondhand pieces', 'Real wood survives the next move.'],
  ['A new phone by default', 'a refurbished one', 'Making a phone causes most of its footprint.'],
];
