export interface Reciter { id: string; name: string; ar: string; style: string; about: string; /** Quran.com recitation, with published word timings */ timed?: number; /** Quran.com recording of each surah in one piece, so ayahs join as they were recited */ whole?: number; /** EveryAyah folders by quality */ dirs?: { kbps: number; dir: string }[]; /** MP3Quran recitation: one file for each surah, with ayah and word timings */ mq?: string; /** Set when some surahs are missing */ surahs?: number[] }
const ea = (...d: [number, string][]) => d.map(([kbps, dir]) => ({ kbps, dir }));
export const RECITERS: Reciter[] = [
  { id: 'alafasy', name: 'Mishary Rashid al-Afasy', ar: 'مشاري راشد العفاسي', style: 'Murattal', about: 'Kuwaiti imam and reciter, among the most widely heard voices today.', timed: 7, whole: 7 },
  { id: 'husary', name: 'Mahmoud Khalil al-Husary', ar: 'محمود خليل الحصري', style: 'Murattal', about: 'Egyptian master (1917 to 1980), known for measured, exact tajweed. A model for learners.', timed: 6, whole: 6 },
  { id: 'husary-muallim', name: 'Mahmoud Khalil al-Husary', ar: 'محمود خليل الحصري', style: 'Teaching', about: 'His slow teaching recitation, made for repeating along.', timed: 12, whole: 12 },
  { id: 'minshawi', name: 'Mohamed Siddiq al-Minshawi', ar: 'محمد صديق المنشاوي', style: 'Murattal', about: 'Egyptian reciter (1920 to 1969), loved for the humility in his voice.', timed: 9, whole: 9 },
  { id: 'minshawi-mujawwad', name: 'Mohamed Siddiq al-Minshawi', ar: 'محمد صديق المنشاوي', style: 'Mujawwad', about: 'His slower, melodic recitation.', timed: 8 },
  { id: 'abdulbasit', name: 'Abdul Basit Abdus-Samad', ar: 'عبد الباسط عبد الصمد', style: 'Murattal', about: 'Egyptian reciter (1927 to 1988), heard across the world for his breath and clarity.', timed: 2, whole: 2 },
  { id: 'abdulbasit-mujawwad', name: 'Abdul Basit Abdus-Samad', ar: 'عبد الباسط عبد الصمد', style: 'Mujawwad', about: 'The celebrated melodic recitation.', timed: 1, whole: 1 },
  { id: 'sudais', name: 'Abdur-Rahman as-Sudais', ar: 'عبد الرحمن السديس', style: 'Murattal', about: 'Imam of the Grand Mosque in Makkah.', timed: 3, whole: 3 },
  { id: 'shuraym', name: 'Saud ash-Shuraym', ar: 'سعود الشريم', style: 'Murattal', about: 'Long-serving imam of the Grand Mosque in Makkah.', timed: 10, whole: 10 },
  { id: 'shatri', name: 'Abu Bakr ash-Shatri', ar: 'أبو بكر الشاطري', style: 'Murattal', about: 'Saudi reciter with a warm, steady pace.', timed: 4, whole: 4 },
  { id: 'rifai', name: 'Hani ar-Rifai', ar: 'هاني الرفاعي', style: 'Murattal', about: 'Imam and reciter from Jeddah, known for emotive recitation.', timed: 5, whole: 5 },
  { id: 'tablawi', name: 'Mohamed al-Tablawi', ar: 'محمد الطبلاوي', style: 'Murattal', about: 'Egyptian reciter (1934 to 2020) of the classical school.', timed: 11 },
  { id: 'muaiqly', name: 'Maher al-Muaiqly', ar: 'ماهر المعيقلي', style: 'Murattal', about: 'Imam of the Grand Mosque in Makkah.', dirs: ea([128, 'MaherAlMuaiqly128kbps'], [64, 'Maher_AlMuaiqly_64kbps']) },
  { id: 'ghamdi', name: 'Saad al-Ghamdi', ar: 'سعد الغامدي', style: 'Murattal', about: 'Saudi reciter, a favourite for memorisation.', dirs: ea([40, 'Ghamadi_40kbps']) },
  { id: 'dussary', name: 'Yasser ad-Dussary', ar: 'ياسر الدوسري', style: 'Murattal', about: 'Imam of the Grand Mosque in Makkah.', dirs: ea([128, 'Yasser_Ad-Dussary_128kbps']), whole: 97 },
  { id: 'qatami', name: 'Nasser al-Qatami', ar: 'ناصر القطامي', style: 'Murattal', about: 'Saudi imam and reciter from Riyadh.', dirs: ea([128, 'Nasser_Alqatami_128kbps']) },
  { id: 'ajamy', name: 'Ahmed al-Ajmi', ar: 'أحمد العجمي', style: 'Murattal', about: 'Saudi reciter with a strong, distinctive tone.', dirs: ea([128, 'ahmed_ibn_ali_al_ajamy_128kbps']) },
  { id: 'ayyoub', name: 'Muhammad Ayyoub', ar: 'محمد أيوب', style: 'Murattal', about: 'Imam of the Prophet’s Mosque in Madinah (1952 to 2016).', dirs: ea([128, 'Muhammad_Ayyoub_128kbps'], [64, 'Muhammad_Ayyoub_64kbps']) },
  { id: 'hudhaify', name: 'Ali al-Hudhaify', ar: 'علي الحذيفي', style: 'Murattal', about: 'Imam of the Prophet’s Mosque in Madinah.', dirs: ea([128, 'Hudhaify_128kbps'], [64, 'Hudhaify_64kbps']) },
  { id: 'jaber', name: 'Ali Jaber', ar: 'علي جابر', style: 'Murattal', about: 'Former imam of the Grand Mosque in Makkah (1954 to 2005).', dirs: ea([64, 'Ali_Jaber_64kbps']) },
  { id: 'jibreel', name: 'Muhammad Jibreel', ar: 'محمد جبريل', style: 'Murattal', about: 'Egyptian reciter, long associated with the Mosque of Amr ibn al-As.', dirs: ea([128, 'Muhammad_Jibreel_128kbps'], [64, 'Muhammad_Jibreel_64kbps']) },
  { id: 'basfar', name: 'Abdullah Basfar', ar: 'عبد الله بصفر', style: 'Murattal', about: 'Saudi reciter and teacher from Jeddah.', dirs: ea([192, 'Abdullah_Basfar_192kbps'], [64, 'Abdullah_Basfar_64kbps']) },
  { id: 'abbad', name: 'Fares Abbad', ar: 'فارس عباد', style: 'Murattal', about: 'Yemeni reciter with a gentle delivery.', dirs: ea([64, 'Fares_Abbad_64kbps']) },
  { id: 'budair', name: 'Salah al-Budair', ar: 'صلاح البدير', style: 'Murattal', about: 'Imam of the Prophet’s Mosque in Madinah.', dirs: ea([128, 'Salah_Al_Budair_128kbps']) },
  { id: 'matroud', name: 'Abdullah Matroud', ar: 'عبد الله المطرود', style: 'Murattal', about: 'Saudi reciter.', dirs: ea([128, 'Abdullah_Matroud_128kbps']) },
  { id: 'juhaynee', name: 'Abdullah Awad al-Juhany', ar: 'عبد الله الجهني', style: 'Murattal', about: 'Imam of the Grand Mosque in Makkah.', dirs: ea([128, 'Abdullaah_3awwaad_Al-Juhaynee_128kbps']) },
  { id: 'qasim', name: 'Abdul Muhsin al-Qasim', ar: 'عبد المحسن القاسم', style: 'Murattal', about: 'Imam of the Prophet’s Mosque in Madinah.', dirs: ea([192, 'Muhsin_Al_Qasim_192kbps']) },
  { id: 'bukhatir', name: 'Salah Bukhatir', ar: 'صلاح بو خاطر', style: 'Murattal', about: 'Emirati reciter from Sharjah.', dirs: ea([128, 'Salaah_AbdulRahman_Bukhatir_128kbps']) },
  { id: 'akhdar', name: 'Ibrahim al-Akhdar', ar: 'إبراهيم الأخضر', style: 'Murattal', about: 'Teacher of recitation in Madinah.', dirs: ea([64, 'Ibrahim_Akhdar_64kbps']) },
  { id: 'husary-mujawwad', name: 'Mahmoud Khalil al-Husary', ar: 'محمود خليل الحصري', style: 'Mujawwad', about: 'His melodic recitation.', dirs: ea([128, 'Husary_128kbps_Mujawwad']) },
  { id: 'neana', name: 'Ahmed Neana', ar: 'أحمد نعينع', style: 'Murattal', about: 'Egyptian reciter.', dirs: ea([128, 'Ahmed_Neana_128kbps']) },
  { id: 'suesy', name: 'Ali Hajjaj as-Suesy', ar: 'علي حجاج السويسي', style: 'Murattal', about: 'Egyptian reciter.', dirs: ea([128, 'Ali_Hajjaj_AlSuesy_128kbps']) },
  { id: 'yassin', name: 'Sahl Yassin', ar: 'سهل ياسين', style: 'Murattal', about: 'Saudi reciter.', dirs: ea([128, 'Sahl_Yassin_128kbps']) },
  { id: 'salamah', name: 'Yaser Salamah', ar: 'ياسر سلامة', style: 'Murattal', about: 'Reciter with a calm, even pace.', dirs: ea([128, 'Yaser_Salamah_128kbps']) },
  { id: 'abdulkareem', name: 'Muhammad Abdul Kareem', ar: 'محمد عبد الكريم', style: 'Murattal', about: 'Reciter of the murattal style.', dirs: ea([128, 'Muhammad_AbdulKareem_128kbps']) },
  { id: 'tunaiji', name: 'Khalifa at-Tunaiji', ar: 'خليفة الطنيجي', style: 'Murattal', about: 'Emirati reciter.', dirs: ea([64, 'khalefa_al_tunaiji_64kbps']), whole: 161 },
  { id: 'qahtani', name: 'Khalid al-Qahtani', ar: 'خالد القحطاني', style: 'Murattal', about: 'Saudi reciter.', dirs: ea([192, 'Khaalid_Abdullaah_al-Qahtaanee_192kbps']) },
  { id: 'alaqimy', name: 'Akram al-Alaqimy', ar: 'أكرم العلاقمي', style: 'Murattal', about: 'Egyptian reciter.', dirs: ea([128, 'Akram_AlAlaqimy_128kbps']) },
];
const pad = (n: number) => String(n).padStart(3, '0');
export function everyAyahUrl(r: Reciter, surah: number, ayah: number, high: boolean): string {
  const dirs = [...r.dirs!].sort((a, b) => b.kbps - a.kbps); const d = high ? dirs[0] : dirs[dirs.length - 1];
  return `https://everyayah.com/data/${d.dir}/${pad(surah)}${pad(ayah)}.mp3`;
}
export const fileName = (surah: number, ayah: number) => `${pad(surah)}${pad(ayah)}.mp3`;
