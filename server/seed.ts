import type {
  AgendaItem,
  AspirasiItem,
  EditorialBlock,
  KnowledgeRepository,
  Leader,
  Publication,
  SiteSettings,
  TickerItem,
} from '../src/types/wacana.ts';

export const IMAGES = {
  hero: '/src/assets/images/hero_featured_movement_1795689324443.jpg',
  kaderisasi: '/src/assets/images/article_kaderisasi_1795689324909.jpg',
  opini: '/src/assets/images/article_opini_1795689325618.jpg',
  pendidikan: '/src/assets/images/article_pendidikan_1795689325579.jpg',
  agenda: '/src/assets/images/agenda_makesta_1795689324328.jpg',
  logo: '/assets/aistudio/image_f87c1c7a.png',
} as const;

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: 'WACANA',
  orgName: 'PAC IPNU-IPPNU Kecamatan Patrol',
  tagline: 'Digital Headquarters · PAC IPNU-IPPNU Patrol',
  slogan: 'Merawat Gagasan, Mengabarkan Pergerakan',
  acronym: 'Wadah Aspirasi, Catatan, Aktualisasi, Nalar dan Aksi',
  established: 'EST. 2025',
  edition: 'Edisi Digital · Vol. I',
  positioning: 'The Digital Headquarters of PAC IPNU-IPPNU Patrol.',
  region: 'Kecamatan Patrol, Kabupaten Indramayu, Jawa Barat',
  naungan: 'Nahdlatul Ulama',
  email: 'redaksi@wacana-patrol.id',
  copyright: '© 2026 PAC IPNU-IPPNU Kecamatan Patrol. Seluruh hak cipta dilindungi.',
  colorMaroon: '#5b1020',
  colorHeritage: '#300812',
  colorRoyal: '#801f35',
  colorGold: '#d6b56d',
  fontHeading: 'Fraunces',
  fontBody: 'Plus Jakarta Sans',
  socialInstagram: '@pacipnuippnupatrol',
  socialYouTube: 'PAC IPNU-IPPNU Patrol',
  portalSopatraUrl: 'https://sipatrapacipnuippnupatrol2628.space-z.ai/',
  portalPendaftaranUrl: 'https://pendaftaranpacinpuippnupatrol.space-z.ai/',
};

export const DEFAULT_BLOCKS: Record<string, EditorialBlock> = {
  'principle.kicker': {
    key: 'principle.kicker',
    group: 'principle',
    label: 'Kicker Prinsip',
    value: 'Etymology · Makna Nama',
  },
  'principle.title': {
    key: 'principle.title',
    group: 'principle',
    label: 'Judul Prinsip',
    value: 'WACANA — bukan sekadar nama, melainkan amanat.',
  },
  'principle.intro': {
    key: 'principle.intro',
    group: 'principle',
    label: 'Pengantar Prinsip',
    value:
      'Setiap huruf menjadi prinsip kerja organisasi. Wadah, Aspirasi, Catatan, Aktualisasi, Nalar, dan Aksi — enam pilar yang menentukan arah pergerakan PAC IPNU-IPPNU Kecamatan Patrol.',
  },
  'letter.W.word': { key: 'letter.W.word', group: 'principle', label: 'Huruf W - Kata', value: 'Wadah' },
  'letter.W.meaning': {
    key: 'letter.W.meaning',
    group: 'principle',
    label: 'Huruf W - Makna',
    value: 'Ruang resmi bagi seluruh aspirasi pelajar untuk didengar dan ditindaklanjuti.',
  },
  'letter.A1.word': { key: 'letter.A1.word', group: 'principle', label: 'Huruf A1 - Kata', value: 'Aspirasi' },
  'letter.A1.meaning': {
    key: 'letter.A1.meaning',
    group: 'principle',
    label: 'Huruf A1 - Makna',
    value: 'Suara organisasi yang dijaga, dimurnikan, dan disalurkan dengan tertib.',
  },
  'letter.C.word': { key: 'letter.C.word', group: 'principle', label: 'Huruf C - Kata', value: 'Catatan' },
  'letter.C.meaning': {
    key: 'letter.C.meaning',
    group: 'principle',
    label: 'Huruf C - Makna',
    value: 'Dokumentasi yang akurat, terkurasi, dan dapat ditelusuri kembali.',
  },
  'letter.A2.word': { key: 'letter.A2.word', group: 'principle', label: 'Huruf A2 - Kata', value: 'Aktualisasi' },
  'letter.A2.meaning': {
    key: 'letter.A2.meaning',
    group: 'principle',
    label: 'Huruf A2 - Makna',
    value: 'Perwujudan nilai organisasi dalam aksi nyata yang terukur.',
  },
  'letter.N.word': { key: 'letter.N.word', group: 'principle', label: 'Huruf N - Kata', value: 'Nalar' },
  'letter.N.meaning': {
    key: 'letter.N.meaning',
    group: 'principle',
    label: 'Huruf N - Makna',
    value: 'Kedalaman berpikir sebagai fondasi setiap gagasan dan keputusan.',
  },
  'letter.A3.word': { key: 'letter.A3.word', group: 'principle', label: 'Huruf A3 - Kata', value: 'Aksi' },
  'letter.A3.meaning': {
    key: 'letter.A3.meaning',
    group: 'principle',
    label: 'Huruf A3 - Makna',
    value: 'Pergerakan nyata yang membawa manfaat bagi pelajar dan masyarakat.',
  },
  'profile.kicker': {
    key: 'profile.kicker',
    group: 'profile',
    label: 'Kicker Profil',
    value: 'Profil · Identitas Organisasi',
  },
  'profile.title': {
    key: 'profile.title',
    group: 'profile',
    label: 'Judul Profil',
    value: 'Sebuah institusi digital yang berakar dan berpandangan jauh.',
  },
  'profile.intro': {
    key: 'profile.intro',
    group: 'profile',
    label: 'Pengantar Profil',
    value:
      'WACANA adalah pintu resmi menuju PAC IPNU-IPPNU Kecamatan Patrol — organisasi pelajar Nahdlatul Ulama yang menempatkan pemikiran, aspirasi, dan aksi sebagai pusat pergerakan.',
  },
  'visi.body': {
    key: 'visi.body',
    group: 'profile',
    label: 'Teks Visi',
    value:
      'Menjadi platform digital resmi PAC IPNU-IPPNU Kecamatan Patrol dengan kualitas desain, arsitektur, pengalaman pengguna, keamanan, dan pengelolaan yang layak menjadi referensi digital organisasi tingkat nasional.',
  },
  'misi.1': {
    key: 'misi.1',
    group: 'profile',
    label: 'Misi 01',
    value: 'Menjadi pusat informasi, publikasi, pemikiran, aspirasi, dan dokumentasi resmi organisasi.',
  },
  'misi.2': {
    key: 'misi.2',
    group: 'profile',
    label: 'Misi 02',
    value: 'Membangun infrastruktur digital yang beridentitas, berarsitektur matang, dan berdaya tahan.',
  },
  'misi.3': {
    key: 'misi.3',
    group: 'profile',
    label: 'Misi 03',
    value: 'Menyediakan mesin publikasi profesional dan sistem administrasi digital yang terintegrasi.',
  },
  'misi.4': {
    key: 'misi.4',
    group: 'profile',
    label: 'Misi 04',
    value: 'Menerapkan perlindungan data yang ketat, pembagian akses yang jelas, dan performa tinggi.',
  },
  'misi.5': {
    key: 'misi.5',
    group: 'profile',
    label: 'Misi 05',
    value: 'Memastikan sistem mudah dikembangkan, dipelihara, dan diwariskan kepada kepengurusan berikutnya.',
  },
};

export const DEFAULT_PUBLICATIONS: Publication[] = [
  {
    id: 'pub-1',
    slug: 'merawat-gagasan-mengabarkan-pergerakan',
    kicker: 'Sorotan Utama',
    title: 'Merawat Gagasan, Mengabarkan Pergerakan: Napas Baru Kepemimpinan Pelajar di Kecamatan Patrol',
    excerpt:
      'Sebuah catatan tentang bagaimana PAC IPNU-IPPNU Kecamatan Patrol menempatkan pemikiran, aspirasi, dan aksi pelajar sebagai pusat pergerakan organisasi di tengah arus zaman.',
    body: `Di tengah derasnya arus informasi digital yang sering kali mengaburkan kedalaman berpikir, pelajar Nahdlatul Ulama di Kecamatan Patrol memilih jalan yang berbeda: membangun rumah gagasan yang terstruktur, terdokumentasi, dan berdampak langsung bagi masyarakat.

Peluncuran WACANA sebagai Digital Headquarters bukan sekadar pembaruan tampilan media organisasi. Ia lahir dari kesadaran kolektif bahwa pergerakan pelajar membutuhkan memori institusional yang rapi. Setiap diskusi kaderisasi, laporan kegiatan ranting, hingga aspirasi pelajar dari sekolah maupun madrasah kini dirangkai dalam satu standar editorial yang dapat dipertanggungjawabkan.

Dalam kerangka ekosistem digital terpadu bersama SIPATRA dan Portal Pendaftaran, WACANA memposisikan diri sebagai etalase pemikiran sekaligus jembatan komunikasi publik. Data administrasi internal tetap terjaga isolasinya di ruang tata kelola pengurus, sementara gagasan, berita, dan panduan literasi terbuka luas untuk diakses pelajar dan masyarakat Pantura Indramayu.

Harapannya sederhana namun mendasar: agar setiap kader yang masuk hari ini dapat membaca jejak langkah pendahulunya, mengasah nalar kritisnya dengan jujur, dan mewariskan tradisi pergerakan yang lebih matang kepada generasi berikutnya.`,
    pullQuote:
      'Pergerakan yang kuat selalu bertumpu pada dua hal: ketajaman gagasan yang dirawat dan keberanian aksi yang terukur.',
    authorName: 'Redaksi WACANA',
    authorRole: 'Pimpinan Redaksi',
    category: 'Berita',
    image: IMAGES.hero,
    gallery: [
      { url: IMAGES.hero, caption: 'Forum diskusi gagasan pengurus PAC IPNU-IPPNU Kecamatan Patrol di ruang literasi.' },
      { url: IMAGES.kaderisasi, caption: 'Suasana konsolidasi kader pelajar dalam persiapan program kerja semester.' },
      { url: IMAGES.agenda, caption: 'Penyelenggaraan rapat koordinasi pimpinan cabang tingkat kecamatan.' },
    ],
    featured: true,
    status: 'PUBLISHED',
    publishedAt: '2025-11-26T00:00:00.000Z',
    order: 1,
  },
  {
    id: 'pub-2',
    slug: 'akhlak-dan-nalar-kaderisasi',
    kicker: 'Kaderisasi',
    title: 'Akhlak dan Nalar: Membangun Generasi Pelajar yang Berakar dan Berdaya',
    excerpt:
      'Refleksi tentang pentingnya menyeimbangkan kedalaman tradisi dengan ketajaman berpikir kritis dalam proses kaderisasi pelajar Nahdlatul Ulama.',
    body: `Kaderisasi di tubuh IPNU dan IPPNU tidak pernah dimaksudkan semata untuk memenuhi daftar hadir kegiatan. Ia adalah proses menempa watak pelajar agar memiliki akar tradisi keilmuan Ahlussunnah wal Jamaah yang kokoh sekaligus daya baca zaman yang jernih.

Di Kecamatan Patrol, tantangan pelajar hari ini berlapis: mulai dari distraksi gawai, kecemasan menentukan arah pendidikan tinggi, hingga keterlibatan sosial di desa masing-masing. Oleh sebab itu, modul kaderisasi terus diperbarui agar dialog antara khazanah kitab klasik dan tantangan kontemporer berlangsung hidup.

Ketika akhlak berjalan beriringan dengan nalar, kader tidak mudah terjebak dalam sikap reaktif. Mereka belajar mendengar sebelum membantah, memverifikasi sebelum menyebarkan, dan bekerja secara kolektif dalam kepanitiaan maupun gerakan sosial di masyarakat.`,
    pullQuote:
      'Akhlak menjaga arah pergerakan agar tetap bermartabat; nalar memastikan langkahnya relevan dengan zaman.',
    authorName: 'Ahmad Fauzan Ramadhan',
    authorRole: 'Ketua Umum PAC Patrol',
    category: 'Kaderisasi',
    image: IMAGES.kaderisasi,
    gallery: [
      { url: IMAGES.kaderisasi, caption: 'Peserta MAKESTA menyimak materi ke-IPNU-IPPNU-an dan keorganisasian.' },
      { url: IMAGES.hero, caption: 'Kelompok diskusi kader membahas studi kasus kepemimpinan pelajar.' },
    ],
    featured: true,
    status: 'PUBLISHED',
    publishedAt: '2025-11-24T00:00:00.000Z',
    order: 2,
  },
  {
    id: 'pub-3',
    slug: 'pelajar-bukan-hanya-pengikut-zaman',
    kicker: 'Opini',
    title: 'Pelajar Bukan Hanya Pengikut Zaman, Tetapi Perekam dan Perubahnya',
    excerpt:
      'Sebuah pemikiran tentang peran pelajar sebagai subjek pergerakan yang membaca zaman dengan jernih dan bertindak dengan keberanian yang terukur.',
    body: `Sering kali pelajar diposisikan hanya sebagai objek pembinaan—kelompok usia yang dianggap belum selesai belajar sehingga cukup menjadi penonton perubahan sosial. Pandangan semacam itu keliru secara historis maupun sosiologis.

Sejarah pergerakan bangsa membuktikan bahwa perubahan besar selalu lahir dari kegelisahan kaum pelajar yang mau membaca realitas sekitarnya dengan jujur. Di Kecamatan Patrol, pelajar putri dan putra Nahdlatul Ulama memiliki ruang yang sangat luas untuk mengambil peran sebagai perekam sekaligus perubah zaman.

Menjadi perekam berarti membiasakan diri menulis catatan, mendokumentasikan persoalan pendidikan lokal, dan mengarsipkan suara pelajar desa agar tidak hilang begitu saja. Menjadi perubah berarti menerjemahkan catatan tersebut menjadi program nyata: kelas literasi akhir pekan, pendampingan siswa sekolah menengah, serta dialog terbuka bersama pemangku kebijakan tingkat kecamatan.

Melalui ruang opini di WACANA, setiap pelajar diajak membuktikan bahwa tulisan yang jernih dapat menggerakkan kesadaran bersama.`,
    pullQuote:
      'Menulis bukan pekerjaan pinggiran dalam organisasi; ia adalah cara merawat kesadaran agar pergerakan tidak kehilangan ingatan.',
    authorName: 'Siti Nur Ainiyah',
    authorRole: 'Ketua PAC IPPNU Patrol',
    category: 'Opini',
    image: IMAGES.opini,
    gallery: [
      { url: IMAGES.opini, caption: 'Meja kerja redaksi opini dan catatan pemikiran pelajar IPPNU Patrol.' },
      { url: IMAGES.pendidikan, caption: 'Sesi membaca dan bedah naskah opini bersama pengurus bidang literasi.' },
      { url: IMAGES.hero, caption: 'Diskusi lintas ranting membahas isu pendidikan pelajar Pantura.' },
    ],
    featured: true,
    status: 'PUBLISHED',
    publishedAt: '2025-11-22T00:00:00.000Z',
    order: 3,
  },
  {
    id: 'pub-4',
    slug: 'literasi-sebagai-aksi',
    kicker: 'Pendidikan',
    title: 'Membaca Bukan Rutinitas: Bagaimana WACANA Menjadikan Literasi Sebagai Aksi',
    excerpt:
      'Inisiatif literasi yang menempatkan membaca sebagai praktik intelektual sekaligus aksi pergerakan dalam keseharian pelajar di Kecamatan Patrol.',
    body: `Program Taman Baca Pelajar dan Bedah Buku bulanan yang digagas Bidang Pendidikan PAC IPNU-IPPNU Kecamatan Patrol berangkat dari kegelisahan sederhana: minat baca tidak akan tumbuh hanya lewat slogan.

Koleksi buku yang dikurasi mencakup pemikiran keislaman Nusantara, sejarah pergerakan pemuda, teknik penulisan jurnalistik, hingga keterampilan manajemen organisasi. Setiap pertemuan bedah buku selalu ditutup dengan satu tugas konkret: menulis resensi singkat atau menyusun gagasan aksi sosial yang relevan dengan kondisi sekolah dan desa peserta.

Dengan cara ini, perpustakaan kecil organisasi berubah menjadi laboratorium gagasan yang hidup setiap pekan.`,
    pullQuote:
      'Buku yang dibaca bersama akan melahirkan pertanyaan baru; pertanyaan yang dijawab bersama akan melahirkan pergerakan.',
    authorName: 'Redaksi WACANA',
    authorRole: 'Bidang Pendidikan',
    category: 'Pendidikan',
    image: IMAGES.pendidikan,
    gallery: [
      { url: IMAGES.pendidikan, caption: 'Kader pelajar menelusuri koleksi buku di Taman Baca PAC Patrol.' },
      { url: IMAGES.opini, caption: 'Catatan resensi buku hasil diskusi mingguan kader.' },
      { url: IMAGES.hero, caption: 'Lingkar diskusi literasi pelajar lintas madrasah.' },
      { url: IMAGES.kaderisasi, caption: 'Presentasi gagasan peserta kelas penulisan pelajar.' },
    ],
    featured: true,
    status: 'PUBLISHED',
    publishedAt: '2025-11-20T00:00:00.000Z',
    order: 4,
  },
  {
    id: 'pub-5',
    slug: 'jejak-pergerakan-arsip-2025',
    kicker: 'Dokumentasi',
    title: 'Jejak Pergerakan: Arsip Visual Kegiatan PAC IPNU-IPPNU Patrol Sepanjang 2025',
    excerpt:
      'Dokumentasi terkurasi yang merangkum napas pergerakan organisasi sepanjang tahun, dari kaderisasi hingga aksi nyata di tengah masyarakat.',
    body: `Sepanjang tahun 2025, PAC IPNU-IPPNU Kecamatan Patrol menyelenggarakan lebih dari dua puluh kegiatan yang menjangkau komisariat sekolah, pimpinan ranting desa, hingga forum sosial kemasyarakatan.

Arsip visual ini dikurasi bukan semata untuk album kenangan, melainkan sebagai bahan evaluasi organisasi. Setiap foto dilengkapi catatan waktu, lokasi, dan konteks program agar kepengurusan mendatang dapat melihat kesinambungan kerja nyata yang telah dibangun.`,
    pullQuote:
      'Arsip yang terawat adalah penghormatan terbaik terhadap kerja keras para kader di lapangan.',
    authorName: 'Tim Media',
    authorRole: 'Administrator Media',
    category: 'Dokumentasi',
    image: IMAGES.agenda,
    gallery: [
      { url: IMAGES.agenda, caption: 'Sidang pleno dan forum dialog pelajar tingkat kecamatan di Gedung MWC NU.' },
      { url: IMAGES.kaderisasi, caption: 'Dokumentasi kelas kaderisasi dasar angkatan 2025.' },
    ],
    featured: true,
    status: 'PUBLISHED',
    publishedAt: '2025-11-18T00:00:00.000Z',
    order: 5,
  },
  {
    id: 'pub-6',
    slug: 'makesta-2025-muharrik-akhir',
    kicker: 'Berita',
    title: 'MAKESTA 2025: Muharrik Akhir Menjadi Pintu Masuk Kaderisasi Generasi Baru',
    excerpt:
      'Penyelenggaraan Masa Kesetiaan Anggota menjadi ajang pembentukan kader pelajar yang berakar pada tradisi keilmuan dan akhlak Nahdlatul Ulama.',
    body: `Panitia Pelaksana MAKESTA PAC IPNU-IPPNU Kecamatan Patrol resmi membuka pendaftaran peserta gelombang akhir untuk tahun 2025. Kegiatan yang akan berlangsung di Aula MWC NU Patrol ini menargetkan pelajar tingkat SMP/MTs, SMA/MA/SMK, serta utusan ranting desa se-Kecamatan Patrol.

Materi yang disiapkan meliputi pengenalan Ahlussunnah wal Jamaah, ke-IPNU-IPPNU-an, kepemimpinan pelajar, serta lokakarya literasi digital. Seluruh proses pendaftaran peserta terhubung langsung dengan Portal Pendaftaran resmi agar verifikasi data peserta berjalan tertib dan akuntabel.`,
    pullQuote:
      'MAKESTA adalah gerbang pertama mengenal jati diri pelajar Nahdlatul Ulama yang berilmu, berakhlak, dan berkhidmat.',
    authorName: 'Panitia MAKESTA',
    authorRole: 'Sekretariat Kegiatan',
    category: 'Berita',
    image: IMAGES.kaderisasi,
    gallery: [
      { url: IMAGES.kaderisasi, caption: 'Sesi penyampaian materi kaderisasi di Aula MWC NU Patrol.' },
      { url: IMAGES.agenda, caption: 'Persiapan aula utama untuk pembukaan MAKESTA 2025.' },
      { url: IMAGES.pendidikan, caption: 'Pembagian buku panduan peserta oleh panitia.' },
    ],
    featured: false,
    status: 'PUBLISHED',
    publishedAt: '2025-11-16T00:00:00.000Z',
    order: 6,
  },
  {
    id: 'pub-7',
    slug: 'komunikasi-publik-pelajar-jernih-terhubung',
    kicker: 'Bidang Komunikasi',
    title: 'Komunikasi Publik Pelajar: Menjaga Arus Informasi yang Jernih dan Terhubung',
    excerpt:
      'Strategi Bidang Komunikasi PAC IPNU-IPPNU Kecamatan Patrol dalam membangun kehumasan yang tertib, responsif, dan menyatukan kanal informasi ranting serta komisariat.',
    body: `Komunikasi bukan sekadar penyampaian pengumuman satu arah setelah kegiatan selesai dilaksanakan. Di PAC IPNU-IPPNU Kecamatan Patrol, Bidang Komunikasi hadir sebagai penghubung antara gagasan pengurus, aspirasi pelajar di sekolah maupun desa, dan masyarakat luas.

Melalui koordinasi kehumasan satu pintu, setiap siaran pers kegiatan, informasi pendaftaran kaderisasi, hingga klarifikasi publik disusun dengan bahasa yang lugas, akurat, dan berimbang. Hal ini menjaga reputasi organisasi sekaligus memudahkan pelajar mencari rujukan resmi tanpa tersesat pada kabar simpang siur.

Bidang Komunikasi juga mengelola keselarasan pesan di media sosial resmi organisasi (@pacipnuippnupatrol) dengan portal berita WACANA agar setiap unggahan visual selalu memiliki pendalaman narasi yang dapat dibaca dan diarsipkan kembali.

Dengan ekosistem komunikasi yang sehat, jarak antara pimpinan cabang, pimpinan ranting desa, dan komisariat sekolah menjadi semakin dekat dan kolaboratif.`,
    pullQuote:
      'Komunikasi yang jernih melahirkan kepercayaan; kepercayaan melahirkan kolaborasi pergerakan yang berkelanjutan.',
    authorName: 'Ahmad Fadhilah',
    authorRole: 'Koordinator Bidang Komunikasi',
    category: 'Komunikasi',
    image: IMAGES.hero,
    gallery: [
      { url: IMAGES.hero, caption: 'Rapat koordinasi Bidang Komunikasi dan Redaksi WACANA membahas agenda siaran publik.' },
      { url: IMAGES.opini, caption: 'Penyusunan siaran pers dan kalender konten media sosial PAC Patrol.' },
      { url: IMAGES.agenda, caption: 'Dokumentasi forum komunikasi bersama utusan ranting dan komisariat.' },
    ],
    featured: true,
    status: 'PUBLISHED',
    publishedAt: '2025-11-25T00:00:00.000Z',
    order: 7,
  },
  {
    id: 'pub-8',
    slug: 'sinergi-media-ranting-komisariat-patrol',
    kicker: 'Bidang Komunikasi',
    title: 'Sinergi Media Ranting & Komisariat: Protokol Siaran Pers Terpadu PAC Patrol',
    excerpt:
      'Panduan kerja Bidang Komunikasi dalam menghimpun laporan kegiatan dari pimpinan ranting dan komisariat agar terpublikasi secara rapi dan seragam.',
    body: `Setiap pekan, berbagai kegiatan pelajar berlangsung di desa-desa dan sekolah se-Kecamatan Patrol—mulai dari rutinan shalawat, diskusi pelajar, hingga bakti lingkungan. Namun tanpa alur komunikasi yang tertata, banyak inisiatif baik tersebut tidak terdokumentasi di tingkat kecamatan.

Bidang Komunikasi menetapkan protokol pelaporan ringan bagi koordinator media ranting dan komisariat: cukup mengirimkan ringkasan 5W+1H, dua foto lanskap terbaik, serta keterangan narasumber dalam waktu maksimal 24 jam setelah acara berlangsung.

Tim komunikasi kemudian menyunting naskah, menyelaraskan identitas visual, dan menerbitkannya melalui kanal WACANA serta media sosial resmi sehingga karya setiap ranting mendapatkan panggung apresiasi yang setara.`,
    pullQuote:
      'Setiap inisiatif baik di ranting dan komisariat layak dikabarkan dengan standar editorial yang bermartabat.',
    authorName: 'Tim Humas & Komunikasi PAC',
    authorRole: 'Bidang Komunikasi',
    category: 'Komunikasi',
    image: IMAGES.opini,
    gallery: [
      { url: IMAGES.opini, caption: 'Lokakarya penyusunan rilis pers dan fotografi lanskap untuk tim media ranting.' },
      { url: IMAGES.pendidikan, caption: 'Pendampingan pengelolaan kanal informasi komisariat sekolah.' },
    ],
    featured: false,
    status: 'PUBLISHED',
    publishedAt: '2025-11-21T00:00:00.000Z',
    order: 8,
  },
  {
    id: 'pub-9',
    slug: 'aksi-nyata-pelajar-peduli-patrol',
    kicker: 'Aksi Nyata',
    title: 'Aksi Nyata Pelajar Peduli: Bakti Sosial, Penghijauan Pesisir, dan Advokasi Siswa Patrol',
    excerpt:
      'Kolaborasi kader IPNU-IPPNU Kecamatan Patrol turun langsung mendampingi masyarakat pesisir melalui kerja bakti lingkungan, santunan pelajar, dan layanan advokasi.',
    body: `Pergerakan pelajar Nahdlatul Ulama tidak pernah berhenti di ruang rapat dan forum diskusi. Melalui bidang Aksi Nyata, PAC IPNU-IPPNU Kecamatan Patrol menggerakkan ratusan kader dari pimpinan ranting desa dan komisariat sekolah untuk hadir langsung di tengah persoalan warga.

Program unggulan Aksi Nyata meliputi kegiatan Jumat Berbagi Pelajar, gerakan tanam pohon peneduh di kawasan pesisir Pantura Patrol, kerja bakti bersih mushala dan fasilitas sekolah, serta posko respon cepat apabila terjadi musibah atau kebutuhan kemanusiaan mendesak.

Selain kegiatan sosial lapangan, bidang Aksi Nyata juga membuka kanal pendampingan dan advokasi dasar bagi siswa yang membutuhkan informasi beasiswa maupun akses layanan pendidikan menengah di Kecamatan Patrol.`,
    pullQuote:
      'Ukuran keberhasilan organisasi pelajar tampak paling jujur dari seberapa nyata manfaatnya dirasakan warga sekitar.',
    authorName: 'Tim Aksi Nyata PAC',
    authorRole: 'Departemen Sosial & Pengabdian',
    category: 'Berita',
    image: IMAGES.hero,
    gallery: [
      { url: IMAGES.hero, caption: 'Kader IPNU-IPPNU Patrol bersiap menyalurkan paket bantuan sosial pelajar.' },
      { url: IMAGES.agenda, caption: 'Koordinasi relawan pelajar ranting se-Kecamatan Patrol.' },
    ],
    featured: false,
    status: 'PUBLISHED',
    publishedAt: '2025-11-19T00:00:00.000Z',
    order: 9,
  },
];

export const DEFAULT_AGENDAS: AgendaItem[] = [
  {
    id: 'ag-1',
    title: 'MAKESTA PAC IPNU-IPPNU Patrol 2025',
    date: '12 Desember 2025',
    day: '12',
    month: 'DES',
    time: '08.00 - Selesai',
    location: 'Aula MWC NU Patrol',
    type: 'Kaderisasi',
    status: 'open',
    description:
      'Masa Kesetiaan Anggota (MAKESTA) tingkat kecamatan sebagai gerbang resmi kaderisasi pelajar putra dan putri Nahdlatul Ulama di Kecamatan Patrol.',
    requirements: [
      'Pelajar usia 13–21 tahun berdomisili atau bersekolah di Kecamatan Patrol',
      'Mengisi formulir pendaftaran pada Portal Pendaftaran resmi',
      'Membawa surat rekomendasi Pimpinan Ranting / Komisariat atau wali',
    ],
    registrationUrl: 'https://pendaftaranpacinpuippnupatrol.space-z.ai/',
    order: 1,
  },
  {
    id: 'ag-2',
    title: 'Bedah Buku: Pelajar dan Pergerakan Zaman',
    date: '20 Desember 2025',
    day: '20',
    month: 'DES',
    time: '13.00 - 15.30',
    location: 'Perpustakaan PAC Patrol',
    type: 'Literasi',
    status: 'upcoming',
    description:
      'Forum diskusi terbuka membedah peran sejarah kaum pelajar dalam tradisi keilmuan dan perubahan sosial di ruang baca PAC Patrol.',
    requirements: [
      'Terbuka untuk seluruh kader IPNU-IPPNU dan pelajar umum',
      'Membawa buku catatan pribadi untuk sesi penulisan ulasan',
    ],
    registrationUrl: 'https://pendaftaranpacinpuippnupatrol.space-z.ai/',
    order: 2,
  },
  {
    id: 'ag-3',
    title: 'Latihan Kepemimpinan Pelajar (LKP) Angkatan VII',
    date: '04 Januari 2026',
    day: '04',
    month: 'JAN',
    time: '09.00 - 16.00',
    location: 'Balai Desa Patrol',
    type: 'Pelatihan',
    status: 'upcoming',
    description:
      'Pelatihan intensif tata kelola rapat, penyusunan program kerja, manajemen konflik, dan komunikasi publik bagi pengurus ranting dan komisariat.',
    requirements: [
      'Telah mengikuti MAKESTA dibuktikan dengan sertifikat atau surat keterangan',
      'Utusan resmi pengurus harian PR atau PK se-Kecamatan Patrol',
    ],
    registrationUrl: 'https://pendaftaranpacinpuippnupatrol.space-z.ai/',
    order: 3,
  },
  {
    id: 'ag-4',
    title: 'Dialog Kebangsaan Pelajar Nahdlatul Ulama',
    date: '18 Januari 2026',
    day: '18',
    month: 'JAN',
    time: '10.00 - 12.30',
    location: 'Gedung MWC NU Patrol',
    type: 'Diskusi',
    status: 'upcoming',
    description:
      'Dialog lintas sekolah dan organisasi kepemudaan membahas etika bermedia digital, literasi kebangsaan, dan peran pemuda desa.',
    requirements: [
      'Mengisi konfirmasi kehadiran melalui Portal Pendaftaran',
      'Mengenakan pakaian batik organisasi atau seragam sekolah rapi',
    ],
    registrationUrl: 'https://pendaftaranpacinpuippnupatrol.space-z.ai/',
    order: 4,
  },
  {
    id: 'ag-5',
    title: 'Aksi Nyata: Bakti Sosial & Bersih Pesisir Pelajar Patrol',
    date: '25 Januari 2026',
    day: '25',
    month: 'JAN',
    time: '07.00 - 11.30',
    location: 'Kawasan Pesisir & Balai Desa Patrol',
    type: 'Aksi Nyata',
    status: 'upcoming',
    description:
      'Kerja bakti lingkungan pesisir, penanaman bibit pohon, dan penyaluran paket perlengkapan belajar bagi siswa madrasah dan sekolah di Kecamatan Patrol.',
    requirements: [
      'Mengenakan seragam lapangan atau kaos organisasi yang nyaman',
      'Koordinasi perlengkapan kebersihan melalui koordinator ranting masing-masing',
    ],
    registrationUrl: 'https://pendaftaranpacinpuippnupatrol.space-z.ai/',
    order: 5,
  },
];

export const DEFAULT_LEADERS: Leader[] = [
  {
    id: 'ld-1',
    name: 'Ahmad Fauzan Ramadhan',
    role: 'Ketua Umum PAC',
    affiliation: 'Pimpinan Anak Cabang',
    bidang: 'Pengawasan Ekosistem & Kebijakan Strategis',
    bio: 'Ahmad Fauzan Ramadhan mengemban amanah sebagai Ketua Umum PAC dan Primary Organization Owner dalam pengawasan ekosistem digital WACANA–SIPATRA. Ia mengoordinasikan keselarasan arah organisasi antara PAC IPNU dan PAC IPPNU Kecamatan Patrol.',
    initials: 'AF',
    period: '2025-2026',
    archived: false,
    isPrimaryOwner: true,
    order: 1,
  },
  {
    id: 'ld-2',
    name: 'Siti Nur Ainiyah',
    role: 'Ketua PAC IPPNU',
    affiliation: 'IPPNU',
    bidang: 'Pemberdayaan Pelajar Putri & Literasi',
    bio: 'Siti Nur Ainiyah merupakan Ketua PAC IPPNU Kecamatan Patrol periode 2025-2026. Ia memimpin pergerakan pelajar putri Nahdlatul Ulama dengan menekankan pendidikan, kaderisasi, dan pemberdayaan pelajar putri berbasis akhlak, nalar, dan aksi.',
    initials: 'SA',
    period: '2025-2026',
    archived: false,
    order: 2,
  },
  {
    id: 'ld-3',
    name: 'Muhammad Rizki Aulia',
    role: 'Ketua PAC IPNU',
    affiliation: 'IPNU',
    bidang: 'Kaderisasi & Konsolidasi Ranting',
    bio: 'Muhammad Rizki Aulia merupakan Ketua PAC IPNU Kecamatan Patrol periode 2025-2026. Lahir dan besar di Patrol, ia memimpin pergerakan pelajar putra dengan fokus pada penguatan kaderisasi, literasi, dan pendampingan komisariat sekolah.',
    initials: 'MR',
    period: '2025-2026',
    archived: false,
    order: 3,
  },
  {
    id: 'ld-4',
    name: 'Fatimah Az-Zahra',
    role: 'Sekretaris PAC IPPNU',
    affiliation: 'IPPNU',
    bidang: 'Tata Kelola Persuratan & Arsip Digital',
    bio: 'Fatimah Az-Zahra mengelola kesekretariatan PAC IPPNU serta menjembatani sinkronisasi dokumentasi kegiatan antara portal administrasi SIPATRA dan arsip publikasi WACANA.',
    initials: 'FZ',
    period: '2025-2026',
    archived: false,
    order: 4,
  },
  {
    id: 'ld-5',
    name: 'Hendra Wijaya Kusuma',
    role: 'Sekretaris PAC IPNU',
    affiliation: 'IPNU',
    bidang: 'Administrasi Organisasi & Aspirasi',
    bio: 'Hendra Wijaya Kusuma mengoordinasikan administrasi persuratan PAC IPNU, jadwal kalender organisasi, serta penindaklanjutan aspirasi pelajar yang masuk melalui layanan WACANA.',
    initials: 'HW',
    period: '2025-2026',
    archived: false,
    order: 5,
  },
  {
    id: 'ld-6',
    name: 'Nadia Rahmawati',
    role: 'Koordinator Redaksi & Media',
    affiliation: 'PAC',
    bidang: 'Jurnalisme Pelajar & Pusat Pengetahuan',
    bio: 'Nadia Rahmawati mengawal standar editorial WACANA, kurasi arsip visual kegiatan, dan penyusunan repositori Pusat Pengetahuan PAC IPNU-IPPNU Kecamatan Patrol.',
    initials: 'NR',
    period: '2025-2026',
    archived: false,
    order: 6,
  },
  {
    id: 'ld-7',
    name: 'Ahmad Fadhilah',
    role: 'Koordinator Bidang Komunikasi',
    affiliation: 'PAC',
    bidang: 'Komunikasi Publik, Humas & Media Ranting',
    bio: 'Ahmad Fadhilah mengoordinasikan kehumasan organisasi, siaran pers resmi, pengelolaan media sosial, dan jejaring komunikasi lintas ranting serta komisariat PAC IPNU-IPPNU Kecamatan Patrol.',
    initials: 'AFD',
    period: '2025-2026',
    archived: false,
    order: 7,
  },
];

export const DEFAULT_TICKER: TickerItem[] = [
  {
    id: 'tk-1',
    text: 'MAKESTA PAC IPNU-IPPNU Patrol 2025 dibuka — pendaftaran peserta aktif hingga 10 Desember.',
    link: '#agenda',
    category: 'Agenda',
    priority: 90,
    active: true,
    order: 1,
  },
  {
    id: 'tk-2',
    text: 'Pengumuman: Latihan Kepemimpinan Pelajar Angkatan VII dibuka 4 Januari 2026.',
    link: '#agenda',
    category: 'Pengumuman',
    priority: 85,
    active: true,
    order: 2,
  },
  {
    id: 'tk-3',
    text: 'Bedah Buku "Pelajar dan Pergerakan Zaman" — 20 Desember 2025 di Perpustakaan PAC Patrol.',
    link: '#agenda',
    category: 'Agenda',
    priority: 80,
    active: true,
    order: 3,
  },
  {
    id: 'tk-4',
    text: 'Opini terbaru: Pelajar Bukan Hanya Pengikut Zaman, Tetapi Perekam dan Perubahnya.',
    link: '#opini',
    category: 'Opini',
    priority: 70,
    active: true,
    order: 4,
  },
  {
    id: 'tk-5',
    text: 'Kaderisasi: Akhlak dan Nalar — membangun generasi pelajar yang berakar dan berdaya.',
    link: '#pendidikan',
    category: 'Kaderisasi',
    priority: 65,
    active: true,
    order: 5,
  },
  {
    id: 'tk-6',
    text: 'Pendidikan: WACANA menjadikan literasi sebagai aksi nyata pelajar Patrol.',
    link: '#pendidikan',
    category: 'Pendidikan',
    priority: 60,
    active: true,
    order: 6,
  },
  {
    id: 'tk-7',
    text: 'Bidang Komunikasi: Protokol siaran pers & sinergi media ranting PAC Patrol resmi diluncurkan.',
    link: '#komunikasi',
    category: 'Komunikasi',
    priority: 58,
    active: true,
    order: 7,
  },
];

export const DEFAULT_REPOSITORIES: KnowledgeRepository[] = [
  {
    id: 'repo-1',
    number: '01',
    title: 'Sejarah & Tradisi NU',
    description:
      'Rangkaian catatan tentang sejarah Nahdlatul Ulama, tradisi keilmuan, dan khazanah pemikiran yang melatari pergerakan pelajar.',
    totalEntries: 42,
    updatedLabel: 'Diperbarui 25 Nov 2025',
    entries: [
      {
        id: 'ke-1',
        code: 'NU-01',
        title: 'Prinsip Tawassuth, Tasamuh, Tawazun, dan I’tidal bagi Pelajar',
        summary: 'Kerangka sikap beragama dan bermasyarakat pelajar Ahlussunnah wal Jamaah.',
        content:
          'Empat pilar fikrah Nahdliyah menjadi kompas bagi kader IPNU-IPPNU dalam bersikap di sekolah dan masyarakat. Tawassuth mengajarkan jalan tengah yang bijak, Tasamuh menumbuhkan kelapangan hati menghormati perbedaan, Tawazun menjaga keseimbangan antara ilmu agama dan sains, serta I’tidal menegakkan keadilan sosial.',
        author: 'Tim Kajian Aswaja PAC Patrol',
        updatedAt: '25 Nov 2025',
      },
      {
        id: 'ke-2',
        code: 'NU-02',
        title: 'Jejak Sejarah IPNU (1954) dan IPPNU (1955)',
        summary: 'Dari Semarang dan Solo menuju pergerakan pelajar di tingkat kecamatan.',
        content:
          'Berdirinya Ikatan Pelajar Nahdlatul Ulama pada 24 Februari 1954 dan Ikatan Pelajar Putri Nahdlatul Ulama pada 2 Maret 1955 menandai lahirnya gerakan pelajar Islam yang memadukan pesantren dan sekolah umum.',
        author: 'Pusat Pengetahuan WACANA',
        updatedAt: '21 Nov 2025',
      },
    ],
  },
  {
    id: 'repo-2',
    number: '02',
    title: 'Panduan Kaderisasi',
    description:
      'Bahan bacaan terstruktur untuk pembentukan kader, dari tingkat dasar hingga lanjutan, sebagai rujukan resmi organisasi.',
    totalEntries: 28,
    updatedLabel: 'Diperbarui 23 Nov 2025',
    entries: [
      {
        id: 'ke-3',
        code: 'KDR-01',
        title: 'Kurikulum Standar MAKESTA Tingkat Kecamatan',
        summary: 'Struktur materi, alur pendampingan instruktur, dan indikator kelulusan peserta.',
        content:
          'MAKESTA mencakup enam materi pokok: Aswaja I, Ke-NU-an, Ke-IPNU-IPPNU-an, Sejarah Perjuangan Bangsa, Keorganisasian Dasar, serta Tradisi Amaliyah Nahdliyah.',
        author: 'Departemen Kaderisasi PAC Patrol',
        updatedAt: '23 Nov 2025',
      },
      {
        id: 'ke-4',
        code: 'KDR-02',
        title: 'Rencana Tindak Lanjut (RTL) Pasca-Kaderisasi',
        summary: 'Skema pendampingan kader baru di Pimpinan Ranting dan Komisariat sekolah.',
        content:
          'Setiap alumni MAKESTA didampingi selama 90 hari pertama melalui lingkar baca, keterlibatan kepanitiaan ranting, dan forum refleksi bulanan.',
        author: 'Departemen Kaderisasi PAC Patrol',
        updatedAt: '19 Nov 2025',
      },
    ],
  },
  {
    id: 'repo-3',
    number: '03',
    title: 'Manajemen Organisasi Pelajar',
    description:
      'Konsep tata kelola, administrasi, dan kepemimpinan organisasi pelajar yang adaptif, profesional, dan dapat diwariskan.',
    totalEntries: 20,
    updatedLabel: 'Diperbarui 25 Nov 2025',
    entries: [
      {
        id: 'ke-5',
        code: 'MNJ-01',
        title: 'Pedoman Tata Persuratan & Penomoran Arsip SIPATRA',
        summary: 'Standar penulisan surat resmi, disposisi, dan pengarsipan digital lintas periode.',
        content:
          'Seluruh surat keluar dan keputusan rapat wajib dicatat dengan indeks klasifikasi organisasi dan disinkronkan melalui portal SIPATRA agar transisi kepengurusan berjalan tanpa kehilangan dokumen.',
        author: 'Sekretariat PAC Patrol',
        updatedAt: '21 Nov 2025',
      },
      {
        id: 'ke-6',
        code: 'MNJ-02',
        title: 'Tata Kelola Rapat & Pengambilan Keputusan Kolektif',
        summary: 'Prosedur musyawarah pengurus harian, notulensi baku, dan evaluasi program.',
        content:
          'Rapat kerja diawali dengan ringkasan evaluasi periode sebelumnya, penetapan indikator capaian, dan pembagian penanggung jawab yang jelas.',
        author: 'Sekretariat PAC Patrol',
        updatedAt: '17 Nov 2025',
      },
      {
        id: 'ke-9',
        code: 'KOM-01',
        title: 'Protokol Kehumasan & Komunikasi Publik Bidang Komunikasi',
        summary: 'Alur penyusunan siaran pers, koordinasi media sosial, dan penghubung ranting.',
        content:
          'Bidang Komunikasi memastikan setiap rilis resmi organisasi memiliki narasumber terverifikasi, dokumentasi foto lanskap yang layak siar, serta keselarasan narasi antara WACANA dan kanal media sosial PAC Patrol.',
        author: 'Bidang Komunikasi PAC Patrol',
        updatedAt: '25 Nov 2025',
      },
      {
        id: 'ke-10',
        code: 'AKS-01',
        title: 'Panduan Bakti Sosial & Posko Aksi Nyata Pelajar Patrol',
        summary: 'Standar koordinasi relawan pelajar, pendataan penerima manfaat, dan pelaporan lapangan.',
        content:
          'Setiap kegiatan Aksi Nyata dilaksanakan berbasis kebutuhan ranting desa, dengan pelibatan kader MAKESTA, pencatatan distribusi bantuan yang transparan, dan dokumentasi laporan publik di WACANA.',
        author: 'Departemen Sosial & Pengabdian PAC Patrol',
        updatedAt: '26 Nov 2025',
      },
    ],
  },
  {
    id: 'repo-4',
    number: '04',
    title: 'Arsip Publikasi',
    description:
      'Kumpulan publikasi resmi PAC IPNU-IPPNU Patrol yang terdokumentasi, terkurasi, dan dapat ditelusuri kembali.',
    totalEntries: 156,
    updatedLabel: 'Diperbarui 26 Nov 2025',
    entries: [
      {
        id: 'ke-7',
        code: 'ARS-01',
        title: 'Pedoman Gaya Editorial & Verifikasi Fakta WACANA',
        summary: 'Kaidah penulisan berita, kolom opini, atribusi foto, dan etika kutipan pelajar.',
        content:
          'Setiap tulisan yang terbit di WACANA melewati pemeriksaan keakuratan nama, tanggal, lokasi, serta kejelasan atribusi penulis sebelum diterbitkan.',
        author: 'Redaksi WACANA',
        updatedAt: '26 Nov 2025',
      },
      {
        id: 'ke-8',
        code: 'ARS-02',
        title: 'Katalog Dokumentasi Pergerakan 2025',
        summary: 'Indeks laporan kegiatan, foto dokumentasi, dan siaran pers sepanjang tahun.',
        content:
          'Berisi rekapitulasi kegiatan tingkat kecamatan, peringatan Hari Santri Nasional, kelas literasi pelajar, dan kerja bakti lingkungan.',
        author: 'Tim Media WACANA',
        updatedAt: '20 Nov 2025',
      },
    ],
  },
];

export const DEFAULT_ASPIRASI: AspirasiItem[] = [
  {
    id: 'asp-1',
    trackingCode: 'WAC-2026-0001',
    name: 'Rafi Pratama',
    email: 'rafi.pelajar@example.id',
    category: 'Literasi & Pendidikan',
    message:
      'Mengusulkan pengadaan kelas penulisan esai dan jurnalistik pelajar setiap Sabtu sore di Perpustakaan PAC Patrol.',
    status: 'Ditindaklanjuti',
    adminNote: 'Usulan disetujui Bidang Pendidikan dan dijadwalkan masuk agenda kelas literasi Desember.',
    createdAt: '2025-11-20T08:30:00.000Z',
    updatedAt: '2025-11-22T10:15:00.000Z',
  },
  {
    id: 'asp-2',
    trackingCode: 'WAC-2026-0002',
    name: 'Naila Safitri',
    email: 'naila.komisariat@example.id',
    category: 'Kaderisasi',
    message:
      'Mohon informasi jadwal pendampingan administrasi untuk pendirian Pimpinan Komisariat baru di wilayah timur Patrol.',
    status: 'Ditinjau',
    adminNote: 'Tim kaderisasi dan sekretariat sedang menjadwalkan kunjungan audiensi ke sekolah terkait.',
    createdAt: '2025-11-24T13:20:00.000Z',
    updatedAt: '2025-11-25T09:00:00.000Z',
  },
];
