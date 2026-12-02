export type PlayerRole = 'OPN' | 'MID' | 'AR' | 'BWL' | 'STK';

export interface Player {
  id: string;
  name: string;
  role: PlayerRole;
  bat: number;
  bowl: number;
  pwr: number;
}

// [name, role, t20Bat, t20Bowl, t20Pwr, testBat, testBowl, testPwr]
export type RawPlayerTuple = [string, PlayerRole, number, number, number, number, number, number];

export interface RawTeamDef {
  id: string;
  name: string;
  short: string;
  c1: string;
  c2: string;
  t20XI: string[];
  t20Bench: string[];
  testXI: string[];
  testBench: string[];
  p: RawPlayerTuple[];
}

export interface IntlTeam {
  id: string;
  name: string;
  short: string;
  c1: string;
  c2: string;
  t20XI: string[];
  t20Bench: string[];
  testXI: string[];
  testBench: string[];
  players: Player[];
  testPlayers: Player[];
}

export const INTL_RAW: Record<string, RawTeamDef> = {
  AFG: {
    id: 'AFG',
    name: 'Afghanistan',
    short: 'AFG',
    c1: '#1d4ed8',
    c2: '#dc2626',
    t20XI: [
      'Rahmanullah Gurbaz', 'Ibrahim Zadran', 'Sediqullah Atal', 'Darwish Rasooli', 'Gulbadin Naib',
      'Azmatullah Omarzai', 'Mohammad Nabi', 'Rashid Khan', 'Mujeeb Ur Rahman', 'Noor Ahmad', 'Fazalhaq Farooqi'
    ],
    t20Bench: [
      'Shahidullah Kamal', 'Mohammad Ishaq', 'Ziaur Rahman Sharifi', 'Abdullah Ahmadzai'
    ],
    testXI: [
      'Abdul Malik', 'Sediqullah Atal', 'Rahmat Shah', 'Hashmatullah Shahidi', 'Ikram Alikhil',
      'Azmatullah Omarzai', 'Shahidullah Kamal', 'Nangeyalia Kharote', 'Zia-ur-Rehman', 'Yamin Ahmadzai', 'Bilal Sami'
    ],
    testBench: [
      'Ibrahim Zadran', 'Bahir Shah', 'AM Ghazanfar', 'Mohammad Saleem'
    ],
    p: [
      ['Rahmanullah Gurbaz', 'OPN', 86, 10, 90, 62, 10, 68],
      ['Ibrahim Zadran', 'OPN', 83, 15, 76, 66, 12, 58],
      ['Sediqullah Atal', 'MID', 80, 15, 79, 60, 12, 57],
      ['Darwish Rasooli', 'MID', 75, 15, 77, 57, 12, 56],
      ['Najibullah Zadran', 'MID', 74, 15, 81, 52, 12, 58],
      ['Azmatullah Omarzai', 'AR', 75, 80, 77, 60, 66, 60],
      ['Mohammad Nabi', 'AR', 68, 81, 74, 52, 65, 54],
      ['Rashid Khan', 'BWL', 54, 95, 67, 44, 73, 48],
      ['Mujeeb Ur Rahman', 'BWL', 30, 86, 35, 24, 67, 26],
      ['Noor Ahmad', 'BWL', 26, 89, 31, 20, 66, 24],
      ['Fazalhaq Farooqi', 'STK', 18, 86, 21, 14, 65, 17],
      ['Naveen-ul-Haq', 'STK', 23, 84, 29, 17, 62, 20],
      ['AM Ghazanfar', 'BWL', 29, 84, 34, 22, 66, 25],
      ['Gulbadin Naib', 'AR', 71, 76, 78, 52, 58, 56],
      ['Nangeyalia Kharote', 'AR', 59, 79, 62, 48, 63, 49],
      ['Rahmat Shah', 'MID', 64, 25, 58, 71, 25, 56],
      ['Hashmatullah Shahidi', 'MID', 62, 15, 54, 69, 18, 54],
      ['Abdul Malik', 'OPN', 58, 10, 56, 61, 10, 54],
      ['Ikram Alikhil', 'MID', 60, 10, 58, 59, 10, 52],
      ['Shahidullah Kamal', 'AR', 64, 69, 62, 56, 61, 54],
      ['Zia-ur-Rehman', 'BWL', 24, 74, 28, 24, 66, 26],
      ['Yamin Ahmadzai', 'STK', 22, 72, 26, 22, 67, 24],
      ['Mohammad Ishaq', 'MID', 73, 10, 75, 55, 10, 55],
      ['Ziaur Rahman Sharifi', 'BWL', 31, 78, 36, 26, 64, 28],
      ['Abdullah Ahmadzai', 'STK', 20, 78, 24, 16, 62, 19],
      ['Hazratullah Zazai', 'OPN', 75, 10, 85, 49, 10, 62],
      ['Karim Janat', 'AR', 64, 74, 71, 48, 58, 52],
      ['Qais Ahmad', 'BWL', 30, 80, 35, 24, 64, 26],
      ['Fareed Ahmad', 'BWL', 20, 79, 24, 15, 62, 18],
      ['Riaz Hassan', 'OPN', 61, 10, 58, 59, 10, 53],
      ['Bahir Shah', 'MID', 58, 12, 54, 63, 15, 52],
      ['Afsar Zazai', 'MID', 57, 10, 54, 57, 10, 52],
      ['Zahir Khan', 'BWL', 18, 76, 22, 18, 65, 20],
      ['Mohammad Saleem', 'STK', 20, 78, 24, 17, 64, 20],
      ['Bilal Sami', 'BWL', 22, 77, 26, 20, 63, 22],
      ['Zubaid Akbari', 'OPN', 66, 52, 66, 55, 45, 54],
      ['Ijaz Ahmadzai', 'AR', 61, 69, 66, 48, 56, 52]
    ]
  },
  AUS: {
    id: 'AUS',
    name: 'Australia',
    short: 'AUS',
    c1: '#eab308',
    c2: '#15803d',
    t20XI: [
      'Travis Head', 'Mitchell Marsh', 'Josh Inglis', 'Tim David', 'Jake Fraser-McGurk',
      'Glenn Maxwell', 'Marcus Stoinis', 'Pat Cummins', 'Nathan Ellis', 'Adam Zampa', 'Josh Hazlewood'
    ],
    t20Bench: [
      'Cameron Green', 'Matthew Short', 'Cooper Connolly', 'Xavier Bartlett'
    ],
    testXI: [
      'Travis Head', 'Jake Weatherald', 'Marnus Labuschagne', 'Steve Smith', 'Alex Carey',
      'Cameron Green', 'Beau Webster', 'Pat Cummins', 'Mitchell Starc', 'Nathan Lyon', 'Josh Hazlewood'
    ],
    testBench: [
      'Matthew Renshaw', 'Josh Inglis', 'Scott Boland', 'Matthew Kuhnemann'
    ],
    p: [
      ['Travis Head', 'OPN', 94, 52, 95, 90, 48, 87],
      ['Mitchell Marsh', 'OPN', 89, 68, 91, 79, 72, 81],
      ['Josh Inglis', 'MID', 87, 10, 89, 81, 10, 80],
      ['Tim David', 'MID', 87, 30, 95, 54, 20, 68],
      ['Jake Fraser-McGurk', 'OPN', 83, 10, 93, 58, 10, 72],
      ['Glenn Maxwell', 'AR', 80, 79, 89, 68, 68, 76],
      ['Marcus Stoinis', 'AR', 75, 79, 83, 56, 64, 66],
      ['Pat Cummins', 'BWL', 48, 91, 56, 52, 95, 55],
      ['Nathan Ellis', 'BWL', 28, 90, 34, 24, 75, 28],
      ['Adam Zampa', 'BWL', 20, 93, 24, 18, 70, 20],
      ['Josh Hazlewood', 'STK', 18, 92, 21, 18, 94, 20],
      ['Cameron Green', 'AR', 77, 81, 80, 82, 85, 76],
      ['Matthew Short', 'OPN', 83, 66, 86, 65, 55, 70],
      ['Cooper Connolly', 'AR', 72, 76, 75, 65, 68, 66],
      ['Xavier Bartlett', 'BWL', 34, 87, 42, 30, 79, 34],
      ['Jake Weatherald', 'OPN', 75, 10, 77, 84, 10, 74],
      ['Steve Smith', 'MID', 76, 35, 76, 94, 45, 74],
      ['Marnus Labuschagne', 'MID', 70, 45, 68, 86, 54, 70],
      ['Alex Carey', 'MID', 76, 10, 75, 86, 10, 76],
      ['Beau Webster', 'AR', 68, 76, 72, 76, 83, 73],
      ['Mitchell Starc', 'STK', 42, 91, 52, 46, 95, 54],
      ['Nathan Lyon', 'BWL', 26, 79, 28, 32, 92, 33],
      ['Scott Boland', 'STK', 18, 79, 20, 22, 93, 24],
      ['Matthew Renshaw', 'OPN', 71, 20, 70, 83, 25, 70],
      ['Matthew Kuhnemann', 'BWL', 22, 77, 24, 24, 86, 25],
      ['Spencer Johnson', 'BWL', 19, 86, 23, 18, 77, 22],
      ['Mitchell Owen', 'OPN', 80, 66, 87, 62, 56, 70],
      ['Nikhil Chaudhary', 'AR', 71, 75, 77, 56, 62, 64],
      ['Jack Edwards', 'AR', 67, 78, 71, 65, 79, 68],
      ['Sam Harper', 'MID', 79, 10, 82, 66, 10, 68],
      ['Joel Davies', 'AR', 67, 77, 73, 58, 67, 64],
      ['Riley Meredith', 'STK', 18, 84, 22, 16, 73, 20],
      ['Billy Stanlake', 'STK', 17, 82, 22, 15, 72, 19],
      ['Usman Khawaja', 'OPN', 72, 10, 68, 84, 10, 67],
      ['Sam Konstas', 'OPN', 74, 10, 76, 80, 10, 74],
      ['Nic Maddinson', 'OPN', 75, 20, 76, 77, 24, 71],
      ['Michael Neser', 'AR', 54, 81, 60, 59, 87, 61],
      ['Brendan Doggett', 'STK', 19, 80, 23, 20, 85, 24],
      ['Ben Dwarshuis', 'BWL', 36, 84, 44, 30, 74, 36],
      ['Sean Abbott', 'BWL', 45, 83, 54, 40, 76, 46],
      ['Aaron Hardie', 'AR', 70, 79, 73, 66, 78, 68],
      ['Todd Murphy', 'BWL', 24, 75, 26, 26, 85, 27]
    ]
  },
  BAN: {
    id: 'BAN',
    name: 'Bangladesh',
    short: 'BAN',
    c1: '#15803d',
    c2: '#dc2626',
    t20XI: [
      'Tanzid Hasan', 'Parvez Hossain Emon', 'Litton Das', 'Towhid Hridoy', 'Saif Hassan',
      'Mahedi Hasan', 'Rishad Hossain', 'Tanzim Hasan Sakib', 'Taskin Ahmed', 'Nasum Ahmed', 'Mustafizur Rahman'
    ],
    t20Bench: [
      'Nurul Hasan', 'Shamim Hossain', 'Mohammad Saifuddin', 'Shoriful Islam'
    ],
    testXI: [
      'Shadman Islam', 'Tanzid Hasan', 'Mominul Haque', 'Najmul Hossain Shanto', 'Mushfiqur Rahim',
      'Mehidy Hasan Miraz', 'Nayeem Hasan', 'Taijul Islam', 'Hasan Mahmud', 'Taskin Ahmed', 'Nahid Rana'
    ],
    testBench: [
      'Litton Das', 'Towhid Hridoy', 'Mahfijul Islam', 'Shoriful Islam'
    ],
    p: [
      ['Tanzid Hasan', 'OPN', 74, 10, 78, 66, 10, 62],
      ['Parvez Hossain Emon', 'OPN', 72, 10, 77, 60, 10, 62],
      ['Litton Das', 'MID', 75, 15, 74, 73, 12, 65],
      ['Towhid Hridoy', 'MID', 77, 15, 77, 67, 12, 64],
      ['Saif Hassan', 'MID', 69, 35, 69, 64, 30, 60],
      ['Mahedi Hasan', 'AR', 55, 77, 58, 46, 68, 48],
      ['Rishad Hossain', 'AR', 53, 78, 64, 42, 67, 50],
      ['Tanzim Hasan Sakib', 'BWL', 30, 76, 36, 24, 68, 28],
      ['Taskin Ahmed', 'BWL', 24, 81, 30, 21, 78, 25],
      ['Nasum Ahmed', 'BWL', 21, 77, 25, 18, 68, 21],
      ['Mustafizur Rahman', 'STK', 14, 83, 17, 12, 72, 15],
      ['Nurul Hasan', 'MID', 67, 10, 71, 61, 10, 59],
      ['Shamim Hossain', 'MID', 66, 35, 73, 54, 28, 58],
      ['Mohammad Saifuddin', 'AR', 52, 74, 58, 44, 64, 48],
      ['Shoriful Islam', 'STK', 19, 77, 23, 17, 73, 20],
      ['Shadman Islam', 'OPN', 58, 10, 56, 68, 10, 55],
      ['Mominul Haque', 'MID', 56, 20, 52, 75, 24, 54],
      ['Najmul Hossain Shanto', 'MID', 69, 18, 67, 73, 18, 61],
      ['Mushfiqur Rahim', 'MID', 68, 10, 63, 77, 10, 61],
      ['Mehidy Hasan Miraz', 'AR', 58, 76, 58, 63, 79, 56],
      ['Nayeem Hasan', 'BWL', 26, 70, 28, 31, 74, 31],
      ['Taijul Islam', 'BWL', 22, 72, 24, 24, 81, 25],
      ['Hasan Mahmud', 'BWL', 17, 74, 20, 16, 75, 19],
      ['Nahid Rana', 'STK', 13, 74, 16, 12, 77, 15],
      ['Mahfijul Islam', 'OPN', 60, 12, 58, 64, 12, 56],
      ['Jaker Ali', 'MID', 68, 10, 73, 64, 10, 62],
      ['Soumya Sarkar', 'OPN', 66, 44, 70, 58, 40, 59],
      ['Shakib Al Hasan', 'AR', 64, 77, 65, 63, 77, 60],
      ['Afif Hossain', 'AR', 60, 44, 63, 52, 40, 54],
      ['Zakir Hasan', 'OPN', 58, 10, 56, 65, 10, 56],
      ['Khaled Ahmed', 'BWL', 15, 69, 18, 15, 71, 18],
      ['Ebadot Hossain', 'STK', 13, 71, 16, 13, 73, 16],
      ['Mahmudul Hasan Joy', 'OPN', 57, 15, 55, 66, 15, 56],
      ['Hasan Murad', 'BWL', 18, 70, 20, 18, 73, 20],
      ['Anamul Haque', 'OPN', 63, 10, 63, 60, 10, 56]
    ]
  },
  ENG: {
    id: 'ENG',
    name: 'England',
    short: 'ENG',
    c1: '#1e3a8a',
    c2: '#dc2626',
    t20XI: [
      'Phil Salt', 'Ben Duckett', 'Jos Buttler', 'Harry Brook', 'Tom Banton',
      'Will Jacks', 'Sam Curran', 'Jamie Overton', 'Liam Dawson', 'Adil Rashid', 'Jofra Archer'
    ],
    t20Bench: [
      'Jacob Bethell', 'Jordan Cox', 'Rehan Ahmed', 'Luke Wood'
    ],
    testXI: [
      'Ben Duckett', 'Emilio Gay', 'Joe Root', 'Harry Brook', 'Jamie Smith',
      'Jacob Bethell', 'Gus Atkinson', 'Liam Patterson-White', 'Ollie Robinson', 'Jofra Archer', 'Josh Tongue'
    ],
    testBench: [
      'Dan Lawrence', 'Jordan Cox', 'Sam Cook', 'Sonny Baker'
    ],
    p: [
      ['Phil Salt', 'OPN', 90, 10, 95, 68, 10, 78],
      ['Ben Duckett', 'OPN', 87, 10, 87, 87, 10, 84],
      ['Jos Buttler', 'MID', 90, 10, 92, 74, 10, 77],
      ['Harry Brook', 'MID', 93, 25, 92, 93, 30, 88],
      ['Tom Banton', 'MID', 83, 10, 87, 68, 10, 72],
      ['Will Jacks', 'AR', 76, 76, 84, 67, 68, 73],
      ['Sam Curran', 'AR', 72, 86, 77, 64, 77, 68],
      ['Jamie Overton', 'BWL', 52, 88, 65, 48, 82, 58],
      ['Liam Dawson', 'BWL', 51, 86, 56, 48, 78, 52],
      ['Adil Rashid', 'BWL', 32, 95, 36, 30, 78, 34],
      ['Jofra Archer', 'STK', 36, 91, 45, 36, 89, 44],
      ['Jacob Bethell', 'AR', 76, 72, 79, 77, 71, 75],
      ['Jordan Cox', 'MID', 82, 10, 85, 79, 10, 76],
      ['Rehan Ahmed', 'AR', 58, 83, 64, 56, 79, 59],
      ['Luke Wood', 'STK', 25, 84, 31, 22, 74, 26],
      ['Emilio Gay', 'OPN', 72, 10, 74, 81, 10, 73],
      ['Joe Root', 'MID', 79, 52, 74, 96, 65, 75],
      ['Jamie Smith', 'MID', 79, 10, 83, 86, 10, 82],
      ['Gus Atkinson', 'BWL', 40, 82, 48, 44, 89, 49],
      ['Liam Patterson-White', 'AR', 58, 76, 60, 62, 82, 61],
      ['Ollie Robinson', 'BWL', 28, 76, 31, 33, 90, 35],
      ['Josh Tongue', 'BWL', 20, 79, 24, 21, 87, 25],
      ['Dan Lawrence', 'MID', 77, 50, 79, 79, 55, 74],
      ['Sam Cook', 'STK', 22, 80, 25, 24, 86, 26],
      ['Sonny Baker', 'STK', 19, 81, 23, 20, 83, 24],
      ['Zak Crawley', 'OPN', 74, 10, 80, 82, 10, 80],
      ['Ollie Pope', 'MID', 73, 10, 74, 83, 10, 75],
      ['Ben Stokes', 'AR', 74, 77, 79, 79, 84, 79],
      ['Mark Wood', 'STK', 26, 87, 34, 27, 89, 34],
      ['Liam Livingstone', 'AR', 74, 72, 86, 62, 62, 74],
      ['James Coles', 'AR', 69, 78, 74, 68, 78, 70],
      ['Aneurin Donald', 'OPN', 79, 10, 85, 68, 10, 74],
      ['Henry Crocombe', 'STK', 19, 80, 23, 20, 82, 24],
      ['Brydon Carse', 'BWL', 42, 84, 51, 44, 85, 50],
      ['Shoaib Bashir', 'BWL', 16, 74, 19, 18, 83, 20],
      ['Jack Leach', 'BWL', 22, 74, 25, 27, 84, 29],
      ['Chris Woakes', 'AR', 56, 81, 62, 60, 85, 62],
      ['Matthew Potts', 'BWL', 26, 78, 31, 28, 84, 32],
      ['Ben Foakes', 'MID', 68, 10, 64, 80, 10, 68]
    ]
  },
  IND: {
    id: 'IND',
    name: 'India',
    short: 'IND',
    c1: '#0284c7',
    c2: '#f97316',
    t20XI: [
      'Abhishek Sharma', 'Sanju Samson', 'Ishan Kishan', 'Suryakumar Yadav', 'Tilak Varma',
      'Hardik Pandya', 'Axar Patel', 'Kuldeep Yadav', 'Varun Chakaravarthy', 'Arshdeep Singh', 'Jasprit Bumrah'
    ],
    t20Bench: [
      'Shreyas Iyer', 'Rinku Singh', 'Shivam Dube', 'Mohammed Siraj'
    ],
    testXI: [
      'Yashasvi Jaiswal', 'KL Rahul', 'Devdutt Padikkal', 'Shubman Gill', 'Rishabh Pant',
      'Ravindra Jadeja', 'Washington Sundar', 'Akash Deep', 'Anshul Kamboj', 'Mohammed Siraj', 'Jasprit Bumrah'
    ],
    testBench: [
      'Dhruv Jurel', 'Nitish Kumar Reddy', 'Prasidh Krishna', 'Kuldeep Yadav'
    ],
    p: [
      ['Abhishek Sharma', 'OPN', 94, 62, 96, 66, 48, 76],
      ['Sanju Samson', 'OPN', 90, 10, 93, 68, 10, 74],
      ['Ishan Kishan', 'MID', 89, 10, 92, 73, 10, 78],
      ['Suryakumar Yadav', 'MID', 92, 18, 94, 66, 15, 70],
      ['Tilak Varma', 'MID', 89, 42, 87, 74, 35, 73],
      ['Hardik Pandya', 'AR', 79, 86, 86, 66, 76, 74],
      ['Axar Patel', 'AR', 72, 88, 75, 72, 85, 69],
      ['Kuldeep Yadav', 'BWL', 25, 91, 29, 26, 89, 28],
      ['Varun Chakaravarthy', 'BWL', 18, 93, 22, 16, 74, 20],
      ['Arshdeep Singh', 'BWL', 21, 91, 25, 20, 79, 24],
      ['Jasprit Bumrah', 'STK', 22, 96, 27, 23, 96, 26],
      ['Shreyas Iyer', 'MID', 88, 15, 87, 81, 15, 76],
      ['Rinku Singh', 'MID', 86, 22, 90, 68, 18, 74],
      ['Shivam Dube', 'AR', 76, 69, 86, 60, 56, 72],
      ['Mohammed Siraj', 'BWL', 20, 86, 24, 21, 89, 25],
      ['Yashasvi Jaiswal', 'OPN', 87, 15, 88, 92, 20, 86],
      ['KL Rahul', 'OPN', 83, 10, 81, 89, 10, 78],
      ['Devdutt Padikkal', 'MID', 79, 10, 79, 83, 10, 75],
      ['Shubman Gill', 'MID', 84, 15, 83, 92, 15, 82],
      ['Rishabh Pant', 'MID', 81, 10, 87, 91, 10, 89],
      ['Ravindra Jadeja', 'AR', 72, 85, 73, 78, 90, 71],
      ['Washington Sundar', 'AR', 66, 83, 68, 72, 86, 67],
      ['Akash Deep', 'BWL', 28, 80, 32, 31, 86, 34],
      ['Anshul Kamboj', 'AR', 50, 78, 54, 54, 83, 56],
      ['Dhruv Jurel', 'MID', 75, 10, 76, 82, 10, 74],
      ['Nitish Kumar Reddy', 'AR', 72, 76, 78, 73, 79, 75],
      ['Prasidh Krishna', 'STK', 19, 82, 23, 20, 86, 23],
      ['Naman Dhir', 'AR', 72, 62, 80, 60, 50, 68],
      ['Mayank Yadav', 'STK', 18, 86, 22, 17, 79, 21],
      ['Bhuvneshwar Kumar', 'BWL', 35, 84, 40, 36, 83, 39],
      ['Harshit Rana', 'BWL', 35, 85, 44, 34, 83, 40],
      ['Gurnoor Brar', 'STK', 20, 80, 25, 20, 82, 24],
      ['Sai Sudharsan', 'OPN', 82, 10, 79, 84, 10, 74],
      ['Sarfaraz Khan', 'MID', 72, 12, 74, 85, 15, 76],
      ['Ruturaj Gaikwad', 'OPN', 85, 10, 82, 77, 10, 72],
      ['Ravi Bishnoi', 'BWL', 20, 86, 24, 18, 74, 21],
      ['Virat Kohli', 'MID', 87, 18, 83, 89, 18, 78],
      ['Rohit Sharma', 'OPN', 89, 20, 91, 86, 20, 83],
      ['Mohammed Shami', 'STK', 26, 88, 32, 27, 90, 32],
      ['Ravichandran Ashwin', 'AR', 60, 85, 58, 66, 91, 58],
      ['Karun Nair', 'MID', 72, 15, 71, 82, 18, 72]
    ]
  },
  IRE: {
    id: 'IRE',
    name: 'Ireland',
    short: 'IRE',
    c1: '#16a34a',
    c2: '#1e3a8a',
    t20XI: [
      'Paul Stirling', 'Ross Adair', 'Harry Tector', 'Lorcan Tucker', 'Tim Tector',
      'Curtis Campher', 'George Dockrell', 'Gareth Delany', 'Mark Adair', 'Matthew Humphreys', 'Josh Little'
    ],
    t20Bench: [
      'Ben Calitz', 'Barry McCarthy', 'Ben White', 'Craig Young'
    ],
    testXI: [
      'Andy Balbirnie', 'Stephen Doheny', 'Cade Carmichael', 'Harry Tector', 'Lorcan Tucker',
      'Curtis Campher', 'Andy McBrine', 'Mark Adair', 'Liam McCarthy', 'Matthew Humphreys', 'Reuben Wilson'
    ],
    testBench: [
      'Paul Stirling', 'Barry McCarthy', 'Craig Young', 'Thomas Mayes'
    ],
    p: [
      ['Paul Stirling', 'OPN', 72, 35, 77, 60, 28, 60],
      ['Ross Adair', 'OPN', 67, 15, 74, 52, 12, 58],
      ['Harry Tector', 'MID', 74, 34, 72, 67, 30, 62],
      ['Lorcan Tucker', 'MID', 70, 10, 69, 63, 10, 58],
      ['Tim Tector', 'MID', 65, 18, 66, 56, 15, 55],
      ['Curtis Campher', 'AR', 60, 72, 63, 54, 66, 55],
      ['George Dockrell', 'AR', 58, 70, 61, 48, 62, 50],
      ['Gareth Delany', 'AR', 55, 71, 63, 44, 60, 50],
      ['Mark Adair', 'BWL', 40, 77, 48, 38, 72, 43],
      ['Matthew Humphreys', 'BWL', 21, 73, 25, 20, 67, 23],
      ['Josh Little', 'STK', 17, 76, 22, 15, 67, 19],
      ['Ben Calitz', 'MID', 64, 10, 65, 55, 10, 54],
      ['Barry McCarthy', 'BWL', 27, 73, 33, 24, 68, 28],
      ['Ben White', 'BWL', 15, 69, 18, 14, 62, 17],
      ['Craig Young', 'STK', 17, 72, 21, 16, 66, 19],
      ['Andy Balbirnie', 'OPN', 66, 15, 62, 65, 15, 56],
      ['Stephen Doheny', 'OPN', 60, 10, 61, 57, 10, 54],
      ['Cade Carmichael', 'MID', 61, 15, 60, 58, 15, 54],
      ['Andy McBrine', 'AR', 48, 70, 48, 50, 69, 47],
      ['Liam McCarthy', 'BWL', 19, 70, 22, 18, 65, 20],
      ['Reuben Wilson', 'STK', 16, 69, 19, 15, 64, 18],
      ['Thomas Mayes', 'STK', 17, 68, 20, 16, 64, 19],
      ['Gavin Hoey', 'BWL', 23, 70, 26, 21, 65, 24],
      ['Neil Rock', 'MID', 62, 10, 66, 54, 10, 56],
      ['Fionn Hand', 'AR', 50, 69, 55, 44, 62, 48],
      ['Graham Hume', 'BWL', 24, 70, 28, 23, 66, 26],
      ['Peter Moor', 'MID', 61, 10, 62, 57, 10, 56],
      ['Jordan Neill', 'AR', 54, 68, 57, 48, 63, 50],
      ['Theo van Woerkom', 'BWL', 17, 68, 20, 16, 63, 19],
      ['Morgan Topping', 'MID', 61, 18, 62, 55, 16, 54],
      ['Sam Topping', 'OPN', 61, 10, 63, 55, 10, 55],
      ['Matthew Foster', 'BWL', 16, 68, 19, 15, 63, 18]
    ]
  },
  NZ: {
    id: 'NZ',
    name: 'New Zealand',
    short: 'NZ',
    c1: '#111827',
    c2: '#9ca3af',
    t20XI: [
      'Finn Allen', 'Tim Seifert', 'Rachin Ravindra', 'Daryl Mitchell', 'Glenn Phillips',
      'Michael Bracewell', 'Mitchell Santner', 'Matt Henry', 'Kyle Jamieson', 'Lockie Ferguson', 'Jacob Duffy'
    ],
    t20Bench: [
      'Devon Conway', 'Mark Chapman', 'James Neesham', 'Ish Sodhi'
    ],
    testXI: [
      'Tom Latham', 'Devon Conway', 'Kane Williamson', 'Rachin Ravindra', 'Daryl Mitchell',
      'Glenn Phillips', 'Mitchell Santner', 'Nathan Smith', 'Kyle Jamieson', 'Matt Henry', "Will O'Rourke"
    ],
    testBench: [
      'Henry Nicholls', 'Tom Blundell', 'Jacob Duffy', 'Ajaz Patel'
    ],
    p: [
      ['Finn Allen', 'OPN', 87, 10, 93, 64, 10, 74],
      ['Tim Seifert', 'OPN', 86, 10, 89, 64, 10, 70],
      ['Rachin Ravindra', 'MID', 86, 75, 84, 88, 75, 79],
      ['Daryl Mitchell', 'MID', 87, 60, 86, 87, 62, 80],
      ['Glenn Phillips', 'MID', 87, 73, 91, 82, 70, 82],
      ['Michael Bracewell', 'AR', 71, 82, 76, 67, 76, 69],
      ['Mitchell Santner', 'AR', 68, 89, 71, 68, 85, 66],
      ['Matt Henry', 'BWL', 34, 90, 42, 35, 92, 41],
      ['Kyle Jamieson', 'BWL', 40, 86, 46, 42, 88, 46],
      ['Lockie Ferguson', 'BWL', 23, 89, 29, 20, 78, 24],
      ['Jacob Duffy', 'STK', 21, 87, 25, 21, 83, 24],
      ['Devon Conway', 'OPN', 84, 10, 80, 85, 10, 74],
      ['Mark Chapman', 'MID', 83, 40, 85, 68, 35, 70],
      ['James Neesham', 'AR', 69, 77, 78, 56, 68, 66],
      ['Ish Sodhi', 'BWL', 27, 85, 33, 24, 75, 28],
      ['Tom Latham', 'OPN', 74, 10, 72, 85, 10, 72],
      ['Kane Williamson', 'MID', 81, 30, 75, 94, 38, 73],
      ['Nathan Smith', 'AR', 56, 80, 62, 59, 83, 61],
      ["Will O'Rourke", 'STK', 19, 82, 24, 20, 88, 24],
      ['Henry Nicholls', 'MID', 70, 10, 69, 84, 10, 71],
      ['Tom Blundell', 'MID', 69, 10, 69, 81, 10, 71],
      ['Ajaz Patel', 'BWL', 20, 75, 22, 22, 84, 23],
      ['Will Young', 'OPN', 76, 10, 74, 83, 10, 72],
      ['Ben Sears', 'BWL', 19, 84, 23, 19, 84, 22],
      ['Adam Milne', 'BWL', 25, 84, 33, 21, 75, 26],
      ['Tim Robinson', 'OPN', 80, 10, 85, 65, 10, 70],
      ['Zakary Foulkes', 'AR', 57, 81, 65, 58, 81, 62],
      ['Bevon Jacobs', 'MID', 78, 22, 85, 64, 18, 70],
      ['Muhammad Abbas', 'AR', 67, 73, 70, 64, 72, 66],
      ['Mitchell Hay', 'MID', 78, 10, 79, 72, 10, 72],
      ['Cole McConchie', 'AR', 64, 76, 66, 60, 72, 62],
      ['Tim Southee', 'STK', 36, 83, 46, 38, 85, 45],
      ['Dean Foxcroft', 'AR', 67, 71, 68, 63, 68, 63],
      ['Blair Tickner', 'BWL', 17, 79, 21, 18, 79, 21]
    ]
  },
  PAK: {
    id: 'PAK',
    name: 'Pakistan',
    short: 'PAK',
    c1: '#10b981',
    c2: '#064e3b',
    t20XI: [
      'Sahibzada Farhan', 'Saim Ayub', 'Fakhar Zaman', 'Salman Ali Agha', 'Hasan Nawaz',
      'Shadab Khan', 'Mohammad Nawaz', 'Arafat Minhas', 'Shaheen Shah Afridi', 'Salman Mirza', 'Abrar Ahmed'
    ],
    t20Bench: [
      'Babar Azam', 'Khawaja Nafay', 'Naseem Shah', 'Sufiyan Muqeem'
    ],
    testXI: [
      'Abdullah Shafique', 'Azan Awais', 'Babar Azam', 'Saud Shakeel', 'Mohammad Rizwan',
      'Salman Ali Agha', 'Aamer Jamal', 'Sajid Khan', 'Noman Ali', 'Shaheen Shah Afridi', 'Mohammad Abbas'
    ],
    testBench: [
      'Shan Masood', 'Muhammad Tayyab Arif', 'Naseem Shah', 'Abrar Ahmed'
    ],
    p: [
      ['Sahibzada Farhan', 'OPN', 90, 10, 90, 68, 10, 70],
      ['Saim Ayub', 'OPN', 86, 70, 88, 76, 58, 78],
      ['Fakhar Zaman', 'MID', 85, 22, 88, 69, 18, 75],
      ['Salman Ali Agha', 'AR', 78, 74, 76, 80, 75, 72],
      ['Hasan Nawaz', 'MID', 82, 28, 87, 66, 20, 72],
      ['Shadab Khan', 'AR', 70, 84, 76, 58, 72, 64],
      ['Mohammad Nawaz', 'AR', 67, 85, 72, 58, 75, 62],
      ['Arafat Minhas', 'AR', 67, 81, 70, 60, 75, 62],
      ['Shaheen Shah Afridi', 'BWL', 32, 90, 42, 32, 87, 40],
      ['Salman Mirza', 'BWL', 20, 85, 25, 18, 76, 22],
      ['Abrar Ahmed', 'STK', 17, 90, 19, 18, 86, 20],
      ['Babar Azam', 'MID', 84, 15, 76, 85, 18, 73],
      ['Khawaja Nafay', 'MID', 80, 15, 83, 66, 12, 70],
      ['Naseem Shah', 'BWL', 28, 86, 34, 29, 86, 33],
      ['Sufiyan Muqeem', 'BWL', 16, 85, 20, 15, 74, 18],
      ['Abdullah Shafique', 'OPN', 72, 10, 70, 81, 10, 69],
      ['Azan Awais', 'OPN', 68, 10, 68, 78, 10, 68],
      ['Saud Shakeel', 'MID', 70, 20, 66, 87, 25, 69],
      ['Mohammad Rizwan', 'MID', 82, 10, 78, 85, 10, 74],
      ['Aamer Jamal', 'AR', 58, 78, 65, 61, 83, 65],
      ['Sajid Khan', 'BWL', 26, 74, 30, 30, 85, 34],
      ['Noman Ali', 'BWL', 28, 74, 30, 34, 87, 34],
      ['Mohammad Abbas', 'BWL', 17, 74, 19, 19, 87, 21],
      ['Shan Masood', 'OPN', 72, 10, 71, 79, 10, 69],
      ['Muhammad Tayyab Arif', 'MID', 74, 15, 74, 78, 15, 70],
      ['Maaz Sadaqat', 'OPN', 79, 70, 81, 70, 64, 72],
      ['Abdul Samad', 'MID', 79, 20, 85, 65, 16, 71],
      ['Mohammad Taha', 'OPN', 74, 15, 74, 76, 15, 70],
      ['Usman Khan', 'MID', 80, 10, 84, 65, 10, 70],
      ['Mohammad Haris', 'MID', 79, 10, 86, 62, 10, 71],
      ['Irfan Khan Niazi', 'MID', 78, 52, 84, 64, 42, 70],
      ['Haris Rauf', 'STK', 16, 86, 20, 14, 75, 18],
      ['Faheem Ashraf', 'AR', 61, 79, 68, 58, 76, 63],
      ['Usman Tariq', 'BWL', 20, 83, 25, 18, 74, 22],
      ['Razaullah', 'AR', 65, 76, 69, 60, 74, 63],
      ['Saqib Khan', 'STK', 19, 81, 23, 19, 78, 22],
      ['Kamran Ghulam', 'MID', 72, 42, 72, 79, 48, 71],
      ['Mir Hamza', 'BWL', 17, 78, 19, 18, 82, 20],
      ['Khurram Shahzad', 'STK', 20, 78, 23, 21, 83, 24]
    ]
  },
  SA: {
    id: 'SA',
    name: 'South Africa',
    short: 'SA',
    c1: '#16a34a',
    c2: '#eab308',
    t20XI: [
      'Quinton de Kock', 'Aiden Markram', 'Ryan Rickelton', 'Dewald Brevis', 'Tristan Stubbs',
      'Donovan Ferreira', 'Marco Jansen', 'Corbin Bosch', 'Keshav Maharaj', 'Kagiso Rabada', 'Anrich Nortje'
    ],
    t20Bench: [
      'David Miller', 'George Linde', 'Lungi Ngidi', 'Kwena Maphaka'
    ],
    testXI: [
      'Aiden Markram', 'Tony de Zorzi', 'Temba Bavuma', 'David Bedingham', 'Ryan Rickelton',
      'Wiaan Mulder', 'Marco Jansen', 'Simon Harmer', 'Keshav Maharaj', 'Kagiso Rabada', 'Anrich Nortje'
    ],
    testBench: [
      'Tristan Stubbs', 'Kyle Verreynne', 'Gerald Coetzee', 'Dane Paterson'
    ],
    p: [
      ['Quinton de Kock', 'OPN', 88, 10, 90, 77, 10, 76],
      ['Aiden Markram', 'OPN', 88, 66, 86, 87, 65, 79],
      ['Ryan Rickelton', 'MID', 84, 10, 85, 84, 10, 78],
      ['Dewald Brevis', 'MID', 87, 45, 91, 74, 38, 80],
      ['Tristan Stubbs', 'MID', 86, 42, 90, 82, 36, 78],
      ['Donovan Ferreira', 'AR', 72, 66, 82, 58, 55, 68],
      ['Marco Jansen', 'AR', 62, 90, 71, 66, 93, 69],
      ['Corbin Bosch', 'AR', 64, 84, 71, 64, 83, 66],
      ['Keshav Maharaj', 'BWL', 38, 87, 42, 40, 89, 42],
      ['Kagiso Rabada', 'BWL', 32, 92, 40, 33, 95, 39],
      ['Anrich Nortje', 'STK', 19, 89, 25, 19, 89, 24],
      ['David Miller', 'MID', 87, 15, 91, 66, 12, 74],
      ['George Linde', 'AR', 63, 81, 69, 60, 80, 62],
      ['Lungi Ngidi', 'BWL', 20, 85, 25, 20, 85, 24],
      ['Kwena Maphaka', 'STK', 17, 82, 21, 17, 80, 21],
      ['Tony de Zorzi', 'OPN', 72, 10, 71, 83, 10, 72],
      ['Temba Bavuma', 'MID', 75, 15, 71, 90, 15, 73],
      ['David Bedingham', 'MID', 73, 15, 74, 84, 15, 74],
      ['Wiaan Mulder', 'AR', 68, 79, 69, 77, 86, 72],
      ['Simon Harmer', 'BWL', 38, 78, 40, 43, 91, 44],
      ['Kyle Verreynne', 'MID', 70, 10, 70, 82, 10, 72],
      ['Gerald Coetzee', 'BWL', 36, 84, 46, 37, 86, 45],
      ['Dane Paterson', 'BWL', 18, 78, 22, 20, 86, 23],
      ['Marques Ackerman', 'MID', 78, 30, 75, 83, 32, 73],
      ['Matthew Breetzke', 'OPN', 82, 10, 81, 79, 10, 75],
      ['Heinrich Klaasen', 'MID', 90, 10, 94, 72, 10, 78],
      ['Lhuan-dre Pretorius', 'OPN', 81, 10, 86, 75, 10, 76],
      ['Bjorn Fortuin', 'BWL', 39, 84, 43, 36, 78, 39],
      ['Jason Smith', 'AR', 67, 75, 73, 64, 74, 67],
      ['Senuran Muthusamy', 'AR', 60, 78, 60, 65, 82, 61],
      ['Reeza Hendricks', 'OPN', 81, 15, 80, 68, 12, 68],
      ['Tabraiz Shamsi', 'BWL', 15, 86, 19, 14, 74, 18],
      ['Nandre Burger', 'BWL', 21, 84, 25, 22, 85, 25],
      ['Ottneil Baartman', 'BWL', 19, 84, 23, 18, 79, 22]
    ]
  },
  SL: {
    id: 'SL',
    name: 'Sri Lanka',
    short: 'SL',
    c1: '#1d4ed8',
    c2: '#eab308',
    t20XI: [
      'Pathum Nissanka', 'Kusal Mendis', 'Kamil Mishara', 'Charith Asalanka', 'Kusal Janith Perera',
      'Dasun Shanaka', 'Kamindu Mendis', 'Wanindu Hasaranga', 'Maheesh Theekshana', 'Dushmantha Chameera', 'Matheesha Pathirana'
    ],
    t20Bench: [
      'Janith Liyanage', 'Dunith Wellalage', 'Nuwan Thushara', 'Eshan Malinga'
    ],
    testXI: [
      'Pathum Nissanka', 'Lahiru Udara', 'Kusal Mendis', 'Dinesh Chandimal', 'Kamindu Mendis',
      'Dhananjaya de Silva', 'Sonal Dinusha', 'Prabath Jayasuriya', 'Milan Rathnayake', 'Asitha Fernando', 'Lahiru Kumara'
    ],
    testBench: [
      'Nishan Madushka', 'Pasindu Sooriyabandara', 'Ramesh Mendis', 'Dilshan Madushanka'
    ],
    p: [
      ['Pathum Nissanka', 'OPN', 86, 15, 84, 84, 15, 76],
      ['Kusal Mendis', 'OPN', 82, 10, 83, 82, 10, 76],
      ['Kamil Mishara', 'MID', 78, 15, 78, 75, 15, 71],
      ['Charith Asalanka', 'MID', 83, 58, 82, 76, 52, 72],
      ['Kusal Janith Perera', 'MID', 81, 10, 86, 73, 10, 75],
      ['Dasun Shanaka', 'AR', 70, 76, 79, 58, 66, 66],
      ['Kamindu Mendis', 'AR', 76, 72, 75, 88, 76, 76],
      ['Wanindu Hasaranga', 'AR', 63, 91, 72, 54, 78, 60],
      ['Maheesh Theekshana', 'BWL', 26, 88, 30, 22, 76, 25],
      ['Dushmantha Chameera', 'BWL', 22, 85, 26, 20, 81, 24],
      ['Matheesha Pathirana', 'STK', 15, 89, 19, 14, 74, 18],
      ['Janith Liyanage', 'AR', 69, 73, 71, 68, 71, 66],
      ['Dunith Wellalage', 'AR', 64, 83, 67, 62, 80, 62],
      ['Nuwan Thushara', 'BWL', 15, 85, 19, 14, 74, 18],
      ['Eshan Malinga', 'BWL', 20, 82, 23, 18, 75, 21],
      ['Lahiru Udara', 'OPN', 72, 10, 72, 80, 10, 71],
      ['Dinesh Chandimal', 'MID', 74, 10, 70, 86, 10, 72],
      ['Dhananjaya de Silva', 'AR', 71, 72, 70, 80, 78, 71],
      ['Sonal Dinusha', 'AR', 66, 74, 65, 73, 79, 67],
      ['Prabath Jayasuriya', 'BWL', 20, 74, 22, 24, 90, 26],
      ['Milan Rathnayake', 'AR', 56, 76, 60, 58, 82, 60],
      ['Asitha Fernando', 'BWL', 19, 80, 22, 20, 88, 23],
      ['Lahiru Kumara', 'STK', 16, 79, 20, 17, 84, 21],
      ['Nishan Madushka', 'OPN', 71, 10, 70, 80, 10, 70],
      ['Pasindu Sooriyabandara', 'MID', 70, 15, 70, 78, 15, 70],
      ['Ramesh Mendis', 'AR', 54, 76, 56, 60, 82, 58],
      ['Dilshan Madushanka', 'BWL', 17, 83, 21, 17, 82, 21],
      ['Pavan Rathnayake', 'MID', 73, 22, 74, 76, 22, 71],
      ['Sahan Arachchige', 'AR', 65, 72, 67, 66, 71, 64],
      ['Chamindu Wickramasinghe', 'AR', 62, 77, 65, 60, 76, 62],
      ['Pramod Madushan', 'BWL', 21, 81, 25, 20, 79, 23],
      ['Angelo Mathews', 'AR', 68, 68, 69, 77, 73, 69],
      ['Avishka Fernando', 'OPN', 78, 10, 80, 69, 10, 69],
      ['Jeffrey Vandersay', 'BWL', 26, 82, 30, 24, 79, 28],
      ['Dimuth Karunaratne', 'OPN', 66, 10, 62, 82, 15, 65],
      ['Vishwa Fernando', 'BWL', 18, 76, 20, 19, 83, 21]
    ]
  },
  WI: {
    id: 'WI',
    name: 'West Indies',
    short: 'WI',
    c1: '#7f1d1d',
    c2: '#f59e0b',
    t20XI: [
      'Brandon King', 'Shai Hope', 'Nicholas Pooran', 'Shimron Hetmyer', 'Sherfane Rutherford',
      'Roston Chase', 'Romario Shepherd', 'Jason Holder', 'Akeal Hosein', 'Gudakesh Motie', 'Shamar Joseph'
    ],
    t20Bench: [
      'Johnson Charles', 'Rovman Powell', 'Matthew Forde', 'Jayden Seales'
    ],
    testXI: [
      'Kraigg Brathwaite', 'Tagenarine Chanderpaul', 'Kavem Hodge', 'Alick Athanaze', 'Joshua Da Silva',
      'Roston Chase', 'Justin Greaves', 'Jason Holder', 'Jomel Warrican', 'Jayden Seales', 'Shamar Joseph'
    ],
    testBench: [
      'John Campbell', 'Keacy Carty', 'Kemar Roach', 'Alzarri Joseph'
    ],
    p: [
      ['Brandon King', 'OPN', 83, 10, 86, 65, 10, 68],
      ['Shai Hope', 'MID', 87, 10, 85, 76, 10, 71],
      ['Nicholas Pooran', 'MID', 90, 10, 94, 68, 10, 76],
      ['Shimron Hetmyer', 'MID', 84, 10, 90, 71, 10, 74],
      ['Sherfane Rutherford', 'MID', 81, 52, 88, 63, 40, 70],
      ['Roston Chase', 'AR', 69, 79, 69, 69, 76, 64],
      ['Romario Shepherd', 'AR', 60, 83, 76, 48, 71, 60],
      ['Jason Holder', 'BWL', 56, 83, 64, 56, 81, 59],
      ['Akeal Hosein', 'BWL', 39, 86, 45, 32, 74, 36],
      ['Gudakesh Motie', 'BWL', 32, 86, 37, 30, 81, 33],
      ['Shamar Joseph', 'STK', 22, 84, 28, 23, 85, 28],
      ['Johnson Charles', 'OPN', 80, 10, 87, 56, 10, 66],
      ['Rovman Powell', 'AR', 75, 44, 87, 56, 36, 68],
      ['Matthew Forde', 'AR', 60, 80, 67, 52, 75, 58],
      ['Jayden Seales', 'BWL', 20, 83, 24, 20, 85, 24],
      ['Kraigg Brathwaite', 'OPN', 60, 15, 54, 76, 24, 60],
      ['Tagenarine Chanderpaul', 'OPN', 58, 10, 54, 74, 10, 58],
      ['Kavem Hodge', 'MID', 66, 52, 65, 76, 60, 66],
      ['Alick Athanaze', 'MID', 73, 25, 75, 77, 28, 70],
      ['Joshua Da Silva', 'MID', 65, 10, 63, 74, 10, 65],
      ['Justin Greaves', 'AR', 62, 72, 63, 69, 76, 64],
      ['Jomel Warrican', 'BWL', 20, 74, 23, 24, 82, 26],
      ['John Campbell', 'OPN', 72, 25, 74, 74, 28, 69],
      ['Keacy Carty', 'MID', 72, 15, 71, 76, 15, 68],
      ['Kemar Roach', 'BWL', 24, 76, 28, 26, 83, 30],
      ['Alzarri Joseph', 'STK', 30, 85, 39, 29, 82, 36],
      ['Evin Lewis', 'OPN', 82, 10, 89, 58, 10, 68],
      ['Andre Russell', 'AR', 74, 80, 88, 52, 64, 68],
      ['Quentin Sampson', 'AR', 67, 76, 76, 56, 68, 64],
      ['Mikyle Louis', 'OPN', 66, 10, 65, 75, 10, 67],
      ['Jewel Andrew', 'OPN', 76, 10, 82, 71, 10, 72],
      ['Kevin Sinclair', 'AR', 56, 76, 60, 57, 77, 58],
      ['Kyle Mayers', 'AR', 70, 74, 77, 65, 72, 69],
      ['Obed McCoy', 'BWL', 19, 82, 24, 16, 71, 20],
      ['Kirk McKenzie', 'MID', 64, 10, 64, 73, 10, 65]
    ]
  },
  ZIM: {
    id: 'ZIM',
    name: 'Zimbabwe',
    short: 'ZIM',
    c1: '#dc2626',
    c2: '#eab308',
    t20XI: [
      'Brian Bennett', 'Tadiwanashe Marumani', 'Brendan Taylor', 'Dion Myers', 'Clive Madande',
      'Sikandar Raza', 'Ryan Burl', 'Bradley Evans', 'Wellington Masakadza', 'Richard Ngarava', 'Blessing Muzarabani'
    ],
    t20Bench: [
      'Tony Munyonga', 'Tashinga Musekiwa', 'Graeme Cremer', 'Tinotenda Maposa'
    ],
    testXI: [
      'Ben Curran', 'Tadiwanashe Marumani', 'Brian Bennett', 'Craig Ervine', 'Sean Williams',
      'Wessly Madhevere', 'Antum Naqvi', 'Bradley Evans', 'Wellington Masakadza', 'Richard Ngarava', 'Blessing Muzarabani'
    ],
    testBench: [
      'Sikandar Raza', 'Graeme Cremer', 'Clive Madande', 'Newman Nyamhuri'
    ],
    p: [
      ['Brian Bennett', 'OPN', 72, 54, 74, 64, 48, 62],
      ['Tadiwanashe Marumani', 'OPN', 67, 10, 72, 56, 10, 58],
      ['Brendan Taylor', 'MID', 69, 10, 68, 65, 10, 60],
      ['Dion Myers', 'MID', 65, 34, 66, 59, 30, 57],
      ['Clive Madande', 'MID', 63, 10, 65, 56, 10, 56],
      ['Sikandar Raza', 'AR', 75, 78, 78, 65, 68, 64],
      ['Ryan Burl', 'AR', 61, 70, 68, 52, 62, 56],
      ['Bradley Evans', 'BWL', 36, 75, 42, 34, 68, 38],
      ['Wellington Masakadza', 'BWL', 26, 72, 29, 24, 65, 27],
      ['Richard Ngarava', 'BWL', 18, 76, 21, 18, 71, 20],
      ['Blessing Muzarabani', 'STK', 20, 79, 24, 20, 74, 23],
      ['Tony Munyonga', 'MID', 62, 36, 65, 54, 32, 55],
      ['Tashinga Musekiwa', 'MID', 63, 32, 69, 53, 28, 57],
      ['Graeme Cremer', 'BWL', 27, 71, 31, 26, 67, 29],
      ['Tinotenda Maposa', 'BWL', 24, 70, 30, 22, 64, 26],
      ['Ben Curran', 'OPN', 62, 12, 60, 61, 15, 56],
      ['Craig Ervine', 'MID', 65, 10, 61, 66, 10, 56],
      ['Sean Williams', 'AR', 64, 68, 63, 64, 67, 58],
      ['Wessly Madhevere', 'AR', 56, 61, 59, 52, 59, 53],
      ['Antum Naqvi', 'AR', 60, 68, 64, 54, 62, 56],
      ['Newman Nyamhuri', 'STK', 15, 70, 18, 15, 66, 18],
      ['Takudzwanashe Kaitano', 'OPN', 58, 10, 56, 58, 10, 53],
      ['Roy Kaia', 'AR', 54, 64, 54, 53, 62, 51],
      ['Faraz Akram', 'AR', 52, 67, 58, 48, 63, 53],
      ['Milton Shumba', 'MID', 60, 45, 62, 55, 42, 55],
      ['Trevor Gwandu', 'BWL', 16, 70, 20, 16, 66, 19],
      ['Joylord Gumbie', 'OPN', 58, 10, 56, 57, 10, 53],
      ['Brandon Mavuta', 'BWL', 30, 69, 38, 28, 64, 34],
      ['Tendai Chatara', 'BWL', 17, 70, 20, 17, 66, 19],
      ['Victor Nyauchi', 'BWL', 15, 68, 18, 15, 65, 18],
      ['Luke Jongwe', 'AR', 48, 68, 54, 44, 62, 49]
    ]
  }
};

function orderSquadByXI(allPlayers: Player[], xiNames: string[], benchNames: string[] = []): Player[] {
  const priority = [...xiNames, ...benchNames];
  if (!priority.length) return allPlayers.map(p => ({ ...p }));
  const byName = new Map(allPlayers.map(p => [p.name, p]));
  const out: Player[] = [];
  const used = new Set<string>();
  priority.forEach(name => {
    const p = byName.get(name);
    if (p && !used.has(p.name)) {
      out.push({ ...p });
      used.add(p.name);
    }
  });
  allPlayers.forEach(p => {
    if (!used.has(p.name)) {
      out.push({ ...p });
      used.add(p.name);
    }
  });
  return out;
}

export function hydrateIntlTeams(rawMap: Record<string, RawTeamDef> = INTL_RAW): Record<string, IntlTeam> {
  const out: Record<string, IntlTeam> = {};
  Object.keys(rawMap).forEach(tid => {
    const t = rawMap[tid];
    const t20BasePlayers: Player[] = t.p.map((row, idx) => ({
      id: `${tid.toLowerCase()}_${idx + 1}`,
      name: row[0],
      role: row[1],
      bat: row[2],
      bowl: row[3],
      pwr: row[4]
    }));
    const testBasePlayers: Player[] = t.p.map((row, idx) => ({
      id: `${tid.toLowerCase()}_${idx + 1}`,
      name: row[0],
      role: row[1],
      bat: row[5],
      bowl: row[6],
      pwr: row[7]
    }));
    out[tid] = {
      id: t.id,
      name: t.name,
      short: t.short,
      c1: t.c1,
      c2: t.c2,
      t20XI: t.t20XI || t20BasePlayers.slice(0, 11).map(p => p.name),
      t20Bench: t.t20Bench || t20BasePlayers.slice(11, 15).map(p => p.name),
      testXI: t.testXI || testBasePlayers.slice(0, 11).map(p => p.name),
      testBench: t.testBench || testBasePlayers.slice(11, 15).map(p => p.name),
      players: orderSquadByXI(t20BasePlayers, t.t20XI, t.t20Bench),
      testPlayers: orderSquadByXI(testBasePlayers, t.testXI, t.testBench)
    };
  });
  return out;
}

export const INTL_TEAMS: Record<string, IntlTeam> = hydrateIntlTeams(INTL_RAW);
