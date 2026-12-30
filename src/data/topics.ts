export interface Topic { id: string; title: string; line: string; refs: string[] }
/** Starting points for reading, chosen by hand. Each reference is checked against the translation in tests. */
export const TOPICS: Topic[] = [
  { id: 'patience', title: 'Patience', line: 'What is promised to those who hold steady', refs: ['2:153', '2:155', '2:177', '3:200', '11:115', '16:127', '39:10', '70:5', '103:3'] },
  { id: 'mercy', title: 'Mercy and forgiveness', line: 'The door that is never closed', refs: ['4:110', '6:54', '7:156', '12:87', '15:49', '39:53', '42:25', '66:8'] },
  { id: 'gratitude', title: 'Gratitude', line: 'Seeing what has been given', refs: ['2:152', '14:7', '16:18', '16:78', '27:40', '31:12', '55:13'] },
  { id: 'parents', title: 'Parents', line: 'Kindness that comes right after worship', refs: ['4:36', '17:23', '17:24', '29:8', '31:14', '46:15'] },
  { id: 'heart', title: 'Rest for the heart', line: 'Fear, grief and finding calm', refs: ['2:286', '3:139', '9:40', '13:28', '65:3', '89:27', '94:5'] },
  { id: 'prayer', title: 'Prayer', line: 'Keeping it, and what it keeps', refs: ['2:45', '2:238', '4:103', '11:114', '17:78', '20:14', '23:2', '29:45'] },
  { id: 'dua', title: 'Supplications', line: 'Words the Quran teaches us to ask with', refs: ['2:201', '2:286', '3:8', '7:23', '14:40', '20:114', '21:87', '25:74'] },
  { id: 'creation', title: 'Signs in creation', line: 'Night and day, rain, mountains and stars', refs: ['2:164', '3:190', '16:66', '21:30', '30:22', '36:38', '51:47', '67:3'] },
  { id: 'justice', title: 'Justice', line: 'Even against yourselves', refs: ['4:58', '4:135', '5:8', '6:152', '16:90', '57:25'] },
  { id: 'charity', title: 'Giving', line: 'Seven ears from a single grain', refs: ['2:261', '2:267', '2:271', '3:92', '9:60', '57:18', '63:10', '76:8'] },
  { id: 'speech', title: 'Speech and manners', line: 'Good words, gossip and truth', refs: ['17:53', '24:27', '31:18', '33:70', '49:11', '49:12', '50:18'] },
  { id: 'tawhid', title: 'The oneness of Allah', line: 'Who He is, in His own words', refs: ['2:163', '2:255', '3:18', '6:103', '21:22', '42:11', '59:22', '112:1'] },
  { id: 'hereafter', title: 'The life to come', line: 'Resurrection, account and return', refs: ['3:185', '18:49', '21:47', '36:78', '75:3', '84:6', '99:7'] },
  { id: 'knowledge', title: 'Knowledge', line: 'The first word revealed was “read”', refs: ['20:114', '35:28', '39:9', '58:11', '96:1', '96:5'] },
];
export const DAILY = ['2:152', '2:186', '2:286', '3:139', '3:173', '3:200', '5:8', '6:59', '7:56', '8:2', '9:51', '10:57', '11:88', '13:28', '14:7', '15:49', '16:97', '16:128', '17:80', '18:10', '20:114', '21:87', '23:1', '24:35', '25:63', '29:69', '31:17', '33:41', '35:2', '39:10', '39:53', '40:60', '41:30', '42:19', '48:4', '49:13', '50:16', '51:56', '55:60', '57:4', '59:18', '64:11', '65:3', '67:2', '73:8', '87:14', '93:5', '94:6', '99:7', '103:3'];
