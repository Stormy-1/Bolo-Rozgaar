













































export const WORKERS = [
{
  id: 'w1',
  name: 'Ramesh Kumar',
  skill: 'plumber',
  skills: ['plumber', 'pipe fitter'],
  rating: 4.9,
  reviews: 237,
  distanceKm: 1.2,
  priceRange: '₹300 – ₹800',
  availability: 'available',
  responseRate: 96,
  verified: true,
  experienceYears: 8,
  city: 'Mumbai',
  image: 'https://images.unsplash.com/photo-1678890026972-ffda4cc5549d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400',
  jobsCompleted: 1234,
  languages: ['Hindi', 'Marathi', 'English'],
  about: 'Expert plumber with 8 years experience in residential & commercial work.'
},
{
  id: 'w2',
  name: 'Suresh Naidu',
  skill: 'electrician',
  skills: ['electrician', 'wiring', 'AC installation'],
  rating: 4.8,
  reviews: 189,
  distanceKm: 0.8,
  priceRange: '₹400 – ₹1200',
  availability: 'available',
  responseRate: 94,
  verified: true,
  experienceYears: 12,
  city: 'Hyderabad',
  image: 'https://images.unsplash.com/photo-1645597454479-14cb0e8bcabe?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400',
  jobsCompleted: 987,
  languages: ['Telugu', 'Hindi', 'English'],
  about: 'Licensed electrician specialising in home wiring, fan fitting & emergency repairs.'
},
{
  id: 'w3',
  name: 'Vijay Patil',
  skill: 'carpenter',
  skills: ['carpenter', 'furniture', 'interior'],
  rating: 4.7,
  reviews: 145,
  distanceKm: 2.1,
  priceRange: '₹500 – ₹2000',
  availability: 'available',
  responseRate: 91,
  verified: true,
  experienceYears: 10,
  city: 'Pune',
  image: 'https://images.unsplash.com/photo-1764116858281-d5933bb2ad4a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400',
  jobsCompleted: 678,
  languages: ['Marathi', 'Hindi'],
  about: 'Skilled carpenter for furniture repair, door fitting and custom woodwork.'
},
{
  id: 'w4',
  name: 'Priya Devi',
  skill: 'cleaner',
  skills: ['cleaner', 'housekeeping', 'deep cleaning'],
  rating: 4.9,
  reviews: 312,
  distanceKm: 0.5,
  priceRange: '₹200 – ₹600',
  availability: 'available',
  responseRate: 98,
  verified: true,
  experienceYears: 5,
  city: 'Bangalore',
  image: 'https://images.unsplash.com/photo-1559307183-517680cd78d5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400',
  jobsCompleted: 892,
  languages: ['Hindi', 'Kannada', 'English'],
  about: 'Professional home cleaner with expertise in deep cleaning and post-construction cleanup.'
},
{
  id: 'w5',
  name: 'Arjun Mechanic',
  skill: 'mechanic',
  skills: ['mechanic', 'two-wheeler', 'car repair'],
  rating: 4.6,
  reviews: 98,
  distanceKm: 3.4,
  priceRange: '₹300 – ₹1500',
  availability: 'busy',
  responseRate: 88,
  verified: true,
  experienceYears: 7,
  city: 'Delhi',
  image: 'https://images.unsplash.com/photo-1767339736147-676bd47eddb6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400',
  jobsCompleted: 445,
  languages: ['Hindi', 'English'],
  about: 'Multi-vehicle mechanic. Bike, car, auto — all types of repair at your doorstep.'
},
{
  id: 'w6',
  name: 'Deepak Sharma',
  skill: 'painter',
  skills: ['painter', 'wall painting', 'polish'],
  rating: 4.7,
  reviews: 167,
  distanceKm: 1.9,
  priceRange: '₹400 – ₹1000',
  availability: 'available',
  responseRate: 93,
  verified: true,
  experienceYears: 9,
  city: 'Jaipur',
  image: 'https://images.unsplash.com/photo-1769512025725-dea1a3b3caa6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400',
  jobsCompleted: 534,
  languages: ['Hindi', 'Rajasthani'],
  about: 'Interior & exterior painter. Available for full room or touch-up painting jobs.'
},
{
  id: 'w7',
  name: 'Anil Technician',
  skill: 'technician',
  skills: ['AC repair', 'fridge', 'washing machine', 'geyser'],
  rating: 4.8,
  reviews: 201,
  distanceKm: 1.5,
  priceRange: '₹350 – ₹1500',
  availability: 'available',
  responseRate: 95,
  verified: true,
  experienceYears: 11,
  city: 'Chennai',
  image: 'https://images.unsplash.com/photo-1678890026972-ffda4cc5549d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400',
  jobsCompleted: 756,
  languages: ['Tamil', 'Hindi', 'English'],
  about: 'Certified appliance technician. AC, fridge, washing machine — all brands serviced.'
},
{
  id: 'w8',
  name: 'Sanjay Plumber',
  skill: 'plumber',
  skills: ['plumber', 'water supply', 'drainage'],
  rating: 4.5,
  reviews: 88,
  distanceKm: 2.7,
  priceRange: '₹250 – ₹700',
  availability: 'available',
  responseRate: 87,
  verified: false,
  experienceYears: 4,
  city: 'Nagpur',
  image: 'https://images.unsplash.com/photo-1645597454479-14cb0e8bcabe?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=400',
  jobsCompleted: 234,
  languages: ['Hindi', 'Marathi'],
  about: 'Young and quick plumber available for emergency calls in Nagpur area.'
}];


export const SAMPLE_JOBS = [
{
  id: 'j1',
  skill: 'plumber',
  description: 'Pipe leakage in bathroom, water dripping constantly',
  urgency: 'emergency',
  status: 'open',
  preferred_date: 'Today',
  preferred_time: 'ASAP',
  location: 'Andheri West, Mumbai',
  budgetEstimate: '₹300–₹800',
  clientName: 'Rahul Mehta',
  postedAt: '10 min ago',
  quotes: [],
  language: 'Hindi'
},
{
  id: 'j2',
  skill: 'electrician',
  description: 'Sparking from switch board in kitchen. Urgent!',
  urgency: 'emergency',
  status: 'open',
  preferred_date: 'Today',
  preferred_time: 'ASAP',
  location: 'Baner, Pune',
  budgetEstimate: '₹400–₹1200',
  clientName: 'Sunita Rao',
  postedAt: '25 min ago',
  quotes: [
  { workerId: 'w2', workerName: 'Suresh Naidu', price: 800, includesMaterial: true, note: 'Can be there in 30 mins', submittedAt: '15 min ago' }],

  language: 'Marathi'
},
{
  id: 'j3',
  skill: 'technician',
  description: 'AC not cooling properly. Gas refill may be needed.',
  urgency: 'normal',
  status: 'open',
  preferred_date: 'Tomorrow',
  preferred_time: '10:00 AM',
  location: 'Banjara Hills, Hyderabad',
  budgetEstimate: '₹500–₹1500',
  clientName: 'Venkat Reddy',
  postedAt: '1 hr ago',
  quotes: [],
  language: 'Telugu'
},
{
  id: 'j4',
  skill: 'carpenter',
  description: 'Main door hinge broken, needs replacement and polish.',
  urgency: 'high',
  status: 'matched',
  preferred_date: 'Today',
  preferred_time: 'Evening',
  location: 'Koregaon Park, Pune',
  budgetEstimate: '₹400–₹1000',
  clientName: 'Priya Joshi',
  postedAt: '2 hr ago',
  workerAssigned: 'Vijay Patil',
  quotes: [
  { workerId: 'w3', workerName: 'Vijay Patil', price: 650, includesMaterial: false, note: 'Will bring tools. Material extra.', submittedAt: '1.5 hr ago' }],

  language: 'Marathi'
},
{
  id: 'j5',
  skill: 'cleaner',
  description: '3BHK deep cleaning needed before family function.',
  urgency: 'normal',
  status: 'open',
  preferred_date: 'Day after tomorrow',
  preferred_time: '9:00 AM',
  location: 'Malad, Mumbai',
  budgetEstimate: '₹600–₹1200',
  clientName: 'Kavita Shah',
  postedAt: '3 hr ago',
  quotes: [],
  language: 'Hindi'
},
{
  id: 'j6',
  skill: 'painter',
  description: '2 room painting - walls only. Light colour preferred.',
  urgency: 'normal',
  status: 'open',
  preferred_date: 'Next week',
  preferred_time: 'Morning',
  location: 'Jaipur',
  budgetEstimate: '₹2000–₹5000',
  clientName: 'Mohan Lal',
  postedAt: '5 hr ago',
  quotes: [],
  language: 'Hindi'
}];


export const SKILL_ICONS = {
  plumber: '🔧',
  electrician: '⚡',
  carpenter: '🪚',
  painter: '🎨',
  mechanic: '🔩',
  cleaner: '🧹',
  technician: '🛠️',
  other: '👷'
};

export const SKILL_COLORS = {
  plumber: '#2563EB',
  electrician: '#D97706',
  carpenter: '#92400E',
  painter: '#7C3AED',
  mechanic: '#475569',
  cleaner: '#059669',
  technician: '#0891B2',
  other: '#6B7280'
};

export const SKILL_BG = {
  plumber: '#DBEAFE',
  electrician: '#FEF3C7',
  carpenter: '#FEF3C7',
  painter: '#EDE9FE',
  mechanic: '#F1F5F9',
  cleaner: '#D1FAE5',
  technician: '#CFFAFE',
  other: '#F3F4F6'
};