export interface Reciter { id: string; name: string; ar: string; style: string; about: string; /** Quran.com recitation, with published word timings */ timed?: number; /** Quran.com recording of each surah in one piece, so ayahs join as they were recited */ whole?: number; /** EveryAyah folders by quality */ dirs?: { kbps: number; dir: string }[]; /** MP3Quran recitation: one unbroken file for each surah, with ayah and word timings. Used after `whole`, and before separate ayahs */ mq?: string; /** Set when some surahs are missing */ surahs?: number[] }
const ea = (...d: [number, string][]) => d.map(([kbps, dir]) => ({ kbps, dir }));
export const RECITERS: Reciter[] = [
  { id: 'alafasy', name: 'Mishary Rashid al-Afasy', ar: 'مشاري راشد العفاسي', style: 'Murattal', about: 'Kuwaiti imam and reciter, among the most widely heard voices today.', timed: 7, whole: 7, mq: 'mishary-alafasy/r1' },
  { id: 'husary', name: 'Mahmoud Khalil al-Husary', ar: 'محمود خليل الحصري', style: 'Murattal', about: 'Egyptian master (1917 to 1980), known for measured, exact tajweed. A model for learners.', timed: 6, whole: 6, mq: 'mahmoud-husary/r1' },
  { id: 'husary-muallim', name: 'Mahmoud Khalil al-Husary', ar: 'محمود خليل الحصري', style: 'Teaching', about: 'His slow teaching recitation, made for repeating along.', timed: 12, whole: 12 },
  { id: 'minshawi', name: 'Mohamed Siddiq al-Minshawi', ar: 'محمد صديق المنشاوي', style: 'Murattal', about: 'Egyptian reciter (1920 to 1969), loved for the humility in his voice.', timed: 9, whole: 9, mq: 'muhammad-minshawi/r1' },
  { id: 'minshawi-mujawwad', name: 'Mohamed Siddiq al-Minshawi', ar: 'محمد صديق المنشاوي', style: 'Mujawwad', about: 'His slower, melodic recitation.', timed: 8, mq: 'muhammad-minshawi/r2' },
  { id: 'abdulbasit', name: 'Abdul Basit Abdus-Samad', ar: 'عبد الباسط عبد الصمد', style: 'Murattal', about: 'Egyptian reciter (1927 to 1988), heard across the world for his breath and clarity.', timed: 2, whole: 2, mq: 'abdulbasit-abdulsamad/r3' },
  { id: 'abdulbasit-mujawwad', name: 'Abdul Basit Abdus-Samad', ar: 'عبد الباسط عبد الصمد', style: 'Mujawwad', about: 'The celebrated melodic recitation.', timed: 1, whole: 1, mq: 'abdulbasit-abdulsamad/r1' },
  { id: 'sudais', name: 'Abdur-Rahman as-Sudais', ar: 'عبد الرحمن السديس', style: 'Murattal', about: 'Imam of the Grand Mosque in Makkah.', timed: 3, whole: 3, mq: 'abdulrahman-sudais/r1' },
  { id: 'shuraym', name: 'Saud ash-Shuraym', ar: 'سعود الشريم', style: 'Murattal', about: 'Long-serving imam of the Grand Mosque in Makkah.', timed: 10, whole: 10, mq: 'saud-shuraim/r1' },
  { id: 'shatri', name: 'Abu Bakr ash-Shatri', ar: 'أبو بكر الشاطري', style: 'Murattal', about: 'Saudi reciter with a warm, steady pace.', timed: 4, whole: 4, mq: 'abubakr-shatri/r1' },
  { id: 'rifai', name: 'Hani ar-Rifai', ar: 'هاني الرفاعي', style: 'Murattal', about: 'Imam and reciter from Jeddah, known for emotive recitation.', timed: 5, whole: 5, mq: 'hani-rifai/r1' },
  { id: 'tablawi', name: 'Mohamed al-Tablawi', ar: 'محمد الطبلاوي', style: 'Murattal', about: 'Egyptian reciter (1934 to 2020) of the classical school.', timed: 11, mq: 'muhammad-tablawi/r1' },
  { id: 'muaiqly', name: 'Maher al-Muaiqly', ar: 'ماهر المعيقلي', style: 'Murattal', about: 'Imam of the Grand Mosque in Makkah.', dirs: ea([128, 'MaherAlMuaiqly128kbps'], [64, 'Maher_AlMuaiqly_64kbps']), mq: 'maher-muaiqly/r1' },
  { id: 'ghamdi', name: 'Saad al-Ghamdi', ar: 'سعد الغامدي', style: 'Murattal', about: 'Saudi reciter, a favourite for memorisation.', dirs: ea([40, 'Ghamadi_40kbps']), mq: 'saad-ghamdi/r1' },
  { id: 'dussary', name: 'Yasser ad-Dussary', ar: 'ياسر الدوسري', style: 'Murattal', about: 'Imam of the Grand Mosque in Makkah.', dirs: ea([128, 'Yasser_Ad-Dussary_128kbps']), whole: 97, mq: 'yasser-dosari/r1' },
  { id: 'qatami', name: 'Nasser al-Qatami', ar: 'ناصر القطامي', style: 'Murattal', about: 'Saudi imam and reciter from Riyadh.', dirs: ea([128, 'Nasser_Alqatami_128kbps']), mq: 'nasser-qatami/r1' },
  { id: 'ajamy', name: 'Ahmed al-Ajmi', ar: 'أحمد العجمي', style: 'Murattal', about: 'Saudi reciter with a strong, distinctive tone.', dirs: ea([128, 'ahmed_ibn_ali_al_ajamy_128kbps']), mq: 'ahmad-ajmi/r1' },
  { id: 'ayyoub', name: 'Muhammad Ayyoub', ar: 'محمد أيوب', style: 'Murattal', about: 'Imam of the Prophet’s Mosque in Madinah (1952 to 2016).', dirs: ea([128, 'Muhammad_Ayyoub_128kbps'], [64, 'Muhammad_Ayyoub_64kbps']), mq: 'muhammad-ayyub/r1' },
  { id: 'hudhaify', name: 'Ali al-Hudhaify', ar: 'علي الحذيفي', style: 'Murattal', about: 'Imam of the Prophet’s Mosque in Madinah.', dirs: ea([128, 'Hudhaify_128kbps'], [64, 'Hudhaify_64kbps']), mq: 'ali-hudhaifi/r1' },
  { id: 'jaber', name: 'Ali Jaber', ar: 'علي جابر', style: 'Murattal', about: 'Former imam of the Grand Mosque in Makkah (1954 to 2005).', dirs: ea([64, 'Ali_Jaber_64kbps']), mq: 'ali-jaber/r1' },
  { id: 'jibreel', name: 'Muhammad Jibreel', ar: 'محمد جبريل', style: 'Murattal', about: 'Egyptian reciter, long associated with the Mosque of Amr ibn al-As.', dirs: ea([128, 'Muhammad_Jibreel_128kbps'], [64, 'Muhammad_Jibreel_64kbps']), mq: 'muhammad-jibreel/r1' },
  { id: 'basfar', name: 'Abdullah Basfar', ar: 'عبد الله بصفر', style: 'Murattal', about: 'Saudi reciter and teacher from Jeddah.', dirs: ea([192, 'Abdullah_Basfar_192kbps'], [64, 'Abdullah_Basfar_64kbps']), mq: 'abdullah-basfar/r1' },
  { id: 'abbad', name: 'Fares Abbad', ar: 'فارس عباد', style: 'Murattal', about: 'Yemeni reciter with a gentle delivery.', dirs: ea([64, 'Fares_Abbad_64kbps']), mq: 'fares-abbad/r1' },
  { id: 'budair', name: 'Salah al-Budair', ar: 'صلاح البدير', style: 'Murattal', about: 'Imam of the Prophet’s Mosque in Madinah.', dirs: ea([128, 'Salah_Al_Budair_128kbps']), mq: 'salah-budair/r1' },
  { id: 'matroud', name: 'Abdullah Matroud', ar: 'عبد الله المطرود', style: 'Murattal', about: 'Saudi reciter.', dirs: ea([128, 'Abdullah_Matroud_128kbps']), mq: 'abdullah-matrood/r1' },
  { id: 'juhaynee', name: 'Abdullah Awad al-Juhany', ar: 'عبد الله الجهني', style: 'Murattal', about: 'Imam of the Grand Mosque in Makkah.', dirs: ea([128, 'Abdullaah_3awwaad_Al-Juhaynee_128kbps']), mq: 'abdullah-juhani/r1' },
  { id: 'qasim', name: 'Abdul Muhsin al-Qasim', ar: 'عبد المحسن القاسم', style: 'Murattal', about: 'Imam of the Prophet’s Mosque in Madinah.', dirs: ea([192, 'Muhsin_Al_Qasim_192kbps']), mq: 'abdulmohsen-qasim/r1' },
  { id: 'bukhatir', name: 'Salah Bukhatir', ar: 'صلاح بو خاطر', style: 'Murattal', about: 'Emirati reciter from Sharjah.', dirs: ea([128, 'Salaah_AbdulRahman_Bukhatir_128kbps']), mq: 'salah-bukhatir/r1' },
  { id: 'akhdar', name: 'Ibrahim al-Akhdar', ar: 'إبراهيم الأخضر', style: 'Murattal', about: 'Teacher of recitation in Madinah.', dirs: ea([64, 'Ibrahim_Akhdar_64kbps']), mq: 'ibrahim-akhdar/r1' },
  { id: 'husary-mujawwad', name: 'Mahmoud Khalil al-Husary', ar: 'محمود خليل الحصري', style: 'Mujawwad', about: 'His melodic recitation.', dirs: ea([128, 'Husary_128kbps_Mujawwad']), mq: 'mahmoud-husary/r2' },
  { id: 'neana', name: 'Ahmed Neana', ar: 'أحمد نعينع', style: 'Murattal', about: 'Egyptian reciter.', dirs: ea([128, 'Ahmed_Neana_128kbps']), mq: 'ahmad-naina/r1' },
  { id: 'suesy', name: 'Ali Hajjaj as-Suesy', ar: 'علي حجاج السويسي', style: 'Murattal', about: 'Egyptian reciter.', dirs: ea([128, 'Ali_Hajjaj_AlSuesy_128kbps']), mq: 'ali-souissi/r1' },
  { id: 'yassin', name: 'Sahl Yassin', ar: 'سهل ياسين', style: 'Murattal', about: 'Saudi reciter.', dirs: ea([128, 'Sahl_Yassin_128kbps']), mq: 'sahl-yassin/r1' },
  { id: 'salamah', name: 'Yaser Salamah', ar: 'ياسر سلامة', style: 'Murattal', about: 'Reciter with a calm, even pace.', dirs: ea([128, 'Yaser_Salamah_128kbps']), mq: 'yasser-salama/r1' },
  { id: 'abdulkareem', name: 'Muhammad Abdul Kareem', ar: 'محمد عبد الكريم', style: 'Murattal', about: 'Reciter of the murattal style.', dirs: ea([128, 'Muhammad_AbdulKareem_128kbps']), mq: 'muhammad-abdulkareem/r1' },
  { id: 'tunaiji', name: 'Khalifa at-Tunaiji', ar: 'خليفة الطنيجي', style: 'Murattal', about: 'Emirati reciter.', dirs: ea([64, 'khalefa_al_tunaiji_64kbps']), whole: 161, mq: 'khalifa-tunaiji/r1' },
  { id: 'qahtani', name: 'Khalid al-Qahtani', ar: 'خالد القحطاني', style: 'Murattal', about: 'Saudi reciter.', dirs: ea([192, 'Khaalid_Abdullaah_al-Qahtaanee_192kbps']), mq: 'khalid-qahtani/r1' },
  { id: 'alaqimy', name: 'Akram al-Alaqimy', ar: 'أكرم العلاقمي', style: 'Murattal', about: 'Egyptian reciter.', dirs: ea([128, 'Akram_AlAlaqimy_128kbps']), mq: 'akram-alaqmi/r1' },
];
const pad = (n: number) => String(n).padStart(3, '0');
export function everyAyahUrl(r: Reciter, surah: number, ayah: number, high: boolean): string {
  const dirs = [...r.dirs!].sort((a, b) => b.kbps - a.kbps); const d = high ? dirs[0] : dirs[dirs.length - 1];
  return `https://everyayah.com/data/${d.dir}/${pad(surah)}${pad(ayah)}.mp3`;
}
export const fileName = (surah: number, ayah: number) => `${pad(surah)}${pad(ayah)}.mp3`;
