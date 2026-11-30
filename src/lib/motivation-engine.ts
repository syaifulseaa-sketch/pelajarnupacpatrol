import type {
  MotivationMilestone,
  MotivationSettings,
  MotivationTone,
  Publication,
  PublicationCategory,
  ReadingMotivationItem,
} from '../types/wacana.ts';

export const MOTIVATION_MILESTONES: MotivationMilestone[] = [20, 40, 60, 80, 100];

export function createDefaultMotivationSettings(): MotivationSettings {
  return {
    enabled: true,
    mode: 'auto',
    tone: 'inspiratif',
    customByCategory: {},
  };
}

export type DetectedArticleTopic =
  | 'pendidikan'
  | 'organisasi'
  | 'kepemimpinan'
  | 'keislaman'
  | 'pemuda'
  | 'opini';

export interface ArticleMotivationAnalysis {
  primaryTopic: DetectedArticleTopic;
  focusPhrase: string;
  coreIdea: string;
}

const TOPIC_KEYWORDS: Record<DetectedArticleTopic, string[]> = {
  pendidikan: [
    'ilmu',
    'belajar',
    'literasi',
    'buku',
    'membaca',
    'sekolah',
    'madrasah',
    'pelajar',
    'pendidikan',
    'pengetahuan',
    'riset',
    'esai',
    'kajian',
  ],
  kepemimpinan: [
    'pemimpin',
    'kepemimpinan',
    'amanah',
    'ketua',
    'keteladanan',
    'keberanian',
    'tanggung jawab',
    'lkp',
    'pengurus',
    'komando',
    'keputusan',
  ],
  keislaman: [
    'islam',
    'aswaja',
    'akhlak',
    'santri',
    'nu',
    'nahdlatul',
    'pesantren',
    'ibadah',
    'doa',
    'kesabaran',
    'kiai',
    'ulama',
    'tadabbur',
  ],
  pemuda: [
    'pemuda',
    'muda',
    'generasi',
    'kreativitas',
    'inovasi',
    'digital',
    'aksi',
    'relawan',
    'pesisir',
    'sosial',
    'perubahan',
    'kontribusi',
  ],
  organisasi: [
    'ipnu',
    'ippnu',
    'makesta',
    'kader',
    'kaderisasi',
    'ranting',
    'komisariat',
    'pac',
    'organisasi',
    'musyawarah',
    'muharrik',
    'rapat',
    'komunikasi',
    'humas',
  ],
  opini: [
    'opini',
    'nalar',
    'kritis',
    'gagasan',
    'pemikiran',
    'wawasan',
    'perspektif',
    'refleksi',
    'kritik',
    'dialog',
    'wacana',
  ],
};

function sanitizeFocusPhrase(title: string): string {
  const cleaned = (title || '')
    .replace(/[“”"']/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'gagasan pergerakan pelajar';
  const words = cleaned.split(' ').slice(0, 7);
  const phrase = words.join(' ');
  return words.length < cleaned.split(' ').length ? `${phrase}…` : phrase;
}

function extractCoreIdea(publication: Pick<Publication, 'excerpt' | 'body' | 'pullQuote'>): string {
  const candidate = (publication.pullQuote || publication.excerpt || '').trim();
  if (candidate.length >= 20) {
    const firstSentence = candidate.split(/[.!?]/)[0]?.trim() || candidate;
    return firstSentence.length > 110 ? `${firstSentence.slice(0, 107).trim()}…` : firstSentence;
  }
  const bodySentence = (publication.body || '').split(/[.!?]/)[0]?.trim() || '';
  if (bodySentence.length >= 20) {
    return bodySentence.length > 110 ? `${bodySentence.slice(0, 107).trim()}…` : bodySentence;
  }
  return 'merawat nalar kritis dan pengabdian pelajar yang bermakna';
}

export function analyzeArticleForMotivation(
  publication: Pick<Publication, 'title' | 'category' | 'excerpt' | 'body' | 'pullQuote'>
): ArticleMotivationAnalysis {
  const haystack = `${publication.title} ${publication.category} ${publication.excerpt} ${publication.body} ${publication.pullQuote || ''}`.toLowerCase();

  const scores: Record<DetectedArticleTopic, number> = {
    pendidikan: 0,
    organisasi: 0,
    kepemimpinan: 0,
    keislaman: 0,
    pemuda: 0,
    opini: 0,
  };

  const categoryPrior: Record<PublicationCategory, DetectedArticleTopic> = {
    Berita: 'organisasi',
    Opini: 'opini',
    Pendidikan: 'pendidikan',
    Kaderisasi: 'kepemimpinan',
    Komunikasi: 'organisasi',
    Dokumentasi: 'pemuda',
  };
  scores[categoryPrior[publication.category] || 'organisasi'] += 2;

  for (const [topic, words] of Object.entries(TOPIC_KEYWORDS) as Array<
    [DetectedArticleTopic, string[]]
  >) {
    for (const kw of words) {
      if (haystack.includes(kw)) {
        scores[topic] += 1;
      }
    }
  }

  let primaryTopic: DetectedArticleTopic = categoryPrior[publication.category] || 'organisasi';
  let bestScore = -1;
  for (const [topic, score] of Object.entries(scores) as Array<[DetectedArticleTopic, number]>) {
    if (score > bestScore) {
      bestScore = score;
      primaryTopic = topic;
    }
  }

  return {
    primaryTopic,
    focusPhrase: sanitizeFocusPhrase(publication.title),
    coreIdea: extractCoreIdea(publication),
  };
}

export function getMilestoneStageLabel(milestone: MotivationMilestone): string {
  switch (milestone) {
    case 20:
      return 'Pembuka Gagasan';
    case 40:
      return 'Penguat Pemahaman';
    case 60:
      return 'Refleksi Inti';
    case 80:
      return 'Dorongan Aksi';
    case 100:
      return 'Refleksi Penutup';
  }
}

export function generateSmartMotivations(
  publication: Pick<Publication, 'id' | 'title' | 'category' | 'excerpt' | 'body' | 'pullQuote'>,
  tone: MotivationTone = 'inspiratif'
): ReadingMotivationItem[] {
  const analysis = analyzeArticleForMotivation(publication);
  const { primaryTopic, focusPhrase, coreIdea } = analysis;

  const tonePrefix: Record<MotivationTone, string> = {
    inspiratif: '',
    reflektif: 'Renungkan sejenak: ',
    akademik: 'Catatan nalar: ',
    gerakan: 'Semangat pergerakan: ',
  };

  const templates: Record<DetectedArticleTopic, Record<MotivationMilestone, string>> = {
    pendidikan: {
      20: `Membuka bacaan "${focusPhrase}" adalah langkah menumbuhkan cinta ilmu yang menerangi masa depan pelajar.`,
      40: `${tonePrefix[tone]}Setiap halaman tentang ${focusPhrase} memperkaya bekal belajar, melatih ketekunan, dan memperluas cakrawala berpikir.`,
      60: `Pesan kunci yang patut direnungkan: "${coreIdea}" — ilmu sejati tumbuh saat dipahami dengan rendah hati.`,
      80: `Jangan biarkan pengetahuan berhenti di layar baca; bawa semangat belajar dari "${focusPhrase}" ke ruang kelas dan lingkar diskusi ranting.`,
      100: `Setiap ilmu yang dibaca dari "${focusPhrase}" adalah benih perubahan bagi masa depan pelajar Patrol. Teruslah belajar, menulis, dan menyalakan obor literasi.`,
    },
    organisasi: {
      20: `Kisah "${focusPhrase}" mengingatkan bahwa organisasi yang kuat lahir dari kader yang setia merawat kebersamaan dan tanggung jawab.`,
      40: `${tonePrefix[tone]}Perjuangan kolektif selalu membutuhkan ketertiban, kerja sama lintas ranting, serta kesediaan mendengarkan sesama anggota.`,
      60: `Inti perjalanan ini tersirat dalam gagasan: "${coreIdea}" — pengabdian yang tulus akan selalu menemukan jalannya.`,
      80: `Terapkan semangat pengabdian dari "${focusPhrase}" dalam musyawarah, kepanitiaan, dan amanah harian di IPNU-IPPNU.`,
      100: `Organisasi bukan sekadar papan nama, melainkan ruang perjuangan dan pengabdian bersama. Jadikan semangat "${focusPhrase}" sebagai langkah nyata menguatkan gerakan pelajar.`,
    },
    kepemimpinan: {
      20: `Membaca "${focusPhrase}" mengajak kita memaknai kepemimpinan sebagai amanah mulia, bukan sekadar kedudukan.`,
      40: `${tonePrefix[tone]}Keteladanan dan keberanian mengambil keputusan bijak selalu berangkat dari kesiapan mendengar suara kader di akar rumput.`,
      60: `Pelajaran kepemimpinan dari naskah ini: "${coreIdea}" — pemimpin sejati hadir memberi arah dan menenangkan barisan.`,
      80: `Mulailah mempraktikkan integritas, disiplin amanah, dan keberanian bertindak dari lingkup kecil kepemimpinan Anda hari ini.`,
      100: `Keteladanan terbaik lahir dari keberanian menjaga amanah hingga tuntas. Bawalah nilai kepemimpinan "${focusPhrase}" menjadi teladan nyata bagi pelajar Kecamatan Patrol.`,
    },
    keislaman: {
      20: `Dari bacaan "${focusPhrase}", kita diajak menautkan kecerdasan berpikir dengan keluhuran akhlak dan ketenangan batin.`,
      40: `${tonePrefix[tone]}Nilai Aswaja dan tradisi keilmuan pesantren mengajarkan kesabaran, adab, serta kebijaksanaan dalam menyikapi perubahan zaman.`,
      60: `Hikmah mendalam yang terhampar: "${coreIdea}" — akhlak mulia menjadikan ilmu memberi keberkahan.`,
      80: `Hidupkan kesabaran, tawadhu, dan kepedulian sosial dari kisah "${focusPhrase}" dalam pergaulan pelajar dan masyarakat sekitar.`,
      100: `Ilmu yang berpijak pada akhlak dan kesabaran akan selalu membawa kedamaian. Semoga hikmah dari "${focusPhrase}" meneguhkan langkah pengabdian kita.`,
    },
    pemuda: {
      20: `Gagasan dalam "${focusPhrase}" menyalakan keyakinan bahwa energi kreativitas generasi muda adalah motor perubahan.`,
      40: `${tonePrefix[tone]}Pelajar dan pemuda tidak pernah kekurangan ide; yang membedakan adalah keberanian merawat konsistensi hingga berdampak.`,
      60: `Sorotan utama bacaan ini: "${coreIdea}" — kontribusi kecil yang dilakukan bersama akan melampaui batas ruang.`,
      80: `Ubah inspirasi dari "${focusPhrase}" menjadi karya nyata, aksi sosial, dan inovasi positif bersama rekan pelajar di sekitar Anda.`,
      100: `Generasi muda tidak hanya menunggu masa depan, tetapi ikut menuliskannya hari ini. Jadilah bagian dari perubahan yang lahir setelah membaca "${focusPhrase}".`,
    },
    opini: {
      20: `Menyelami "${focusPhrase}" adalah latihan merawat pemikiran kritis dan keberanian menyuarakan gagasan dengan jernih.`,
      40: `${tonePrefix[tone]}Wawasan yang matang tumbuh ketika kita berani membaca persoalan dari berbagai sudut tanpa tergesa-gesa menghakimi.`,
      60: `Titik temu refleksi dari opini ini: "${coreIdea}" — nalar yang merdeka selalu berpihak pada kemaslahatan.`,
      80: `Jangan berhenti sebagai penikmat argumen; tuliskan tanggapan sehat, ajak berdialog, dan hadirkan solusi di lingkungan pelajar.`,
      100: `Setiap gagasan kritis yang dibaca dengan jujur akan memperluas kedewasaan berpikir. Teruslah merawat keberanian berpendapat dan nalar jernih bersama WACANA.`,
    },
  };

  const selected = templates[primaryTopic];
  const usedTexts = new Set<string>();

  return MOTIVATION_MILESTONES.map((milestone, index) => {
    let text = selected[milestone];
    if (usedTexts.has(text)) {
      text = `${text} (Tahap ${index + 1})`;
    }
    usedTexts.add(text);
    return {
      id: `mot-${publication.id}-${milestone}`,
      milestone,
      text,
      source: 'category',
    };
  });
}

export function resolveArticleMotivations(
  publication: Publication,
  settings?: MotivationSettings
): ReadingMotivationItem[] {
  const effectiveSettings = settings || createDefaultMotivationSettings();
  if (!effectiveSettings.enabled || publication.motivationEnabled === false) {
    return [];
  }

  const generated = generateSmartMotivations(publication, effectiveSettings.tone);
  const categoryCustoms = effectiveSettings.customByCategory?.[publication.category] || [];
  const articleCustoms = publication.customMotivations || [];

  const seenTexts = new Set<string>();
  return MOTIVATION_MILESTONES.map((milestone, idx) => {
    const articleItem = articleCustoms.find((m) => m.milestone === milestone && m.text.trim());
    const categoryItem = categoryCustoms.find((m) => m.milestone === milestone && m.text.trim());
    const fallbackItem = generated[idx];

    const chosen =
      effectiveSettings.mode === 'manual'
        ? articleItem || categoryItem || fallbackItem
        : articleItem || categoryItem || fallbackItem;

    let finalText = chosen.text.trim();
    if (seenTexts.has(finalText)) {
      finalText = fallbackItem.text;
    }
    seenTexts.add(finalText);

    return {
      ...chosen,
      text: finalText,
    };
  });
}
