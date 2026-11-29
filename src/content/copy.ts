export const owner = {
  name: 'Kaan Emre Atmaca',
  username: 'KaanEmresoftware',
  linkedin: 'kaan-atmacaa',
  role: 'yazılım mühendisliği öğrencisi · siber güvenlik analisti',
  stack: ['HTML', 'CSS', 'JavaScript', 'Java', 'Spring Boot', 'Python', 'C'],
} as const;

export const isFilled = (value: string): boolean => value.length > 0 && !value.includes('[');

export const links = {
  github: `https://github.com/${owner.username}`,
  linkedin: `https://www.linkedin.com/in/${owner.linkedin}`,
} as const;

export const title = { first: 'YAZILIM', second: 'MÜHENDİSİ' } as const;

export const hero = {
  signature: `// ${owner.name}`,
  intro:
    "Yazılım mühendisliği öğrencisi. İnönü Üniversitesi Dijital Dönüşüm Ofisi'nde siber güvenlik analisti olarak çalışıyor.",
} as const;

const introLine = 'YAZILIM MÜHENDİSLİĞİ ÖĞRENCİSİ';
const introName = 'KAAN EMRE ATMACA';
export const intro = {
  line: introLine,
  name: introName,
  announcement: `${introLine}. ${introName}. Atlamak için herhangi bir tuşa basın.`,
} as const;

export const teardown = {
  paragraphs: [
    'Her donanım parçası bir yetkinliği temsil eder. Ekran kullanıcıya dokunan katman, işlemci iş mantığı, TPM çipi ise güvenin kökü.',
    'Kapağı açınca görünen arayüzdür; asıl güven, içeride kimsenin bakmadığı yerde kurulur.',
  ],
  cta: ['Bir parçanın', 'üzerine gel'],
  ctaTouch: ['Bir parçaya', 'dokun'],
} as const;

export const hoverParts = [
  'cpu',
  'ram',
  'ssd',
  'tpm_chip',
  'wifi_module',
  'cooling',
  'battery',
  'keyboard',
  'display_panel',
  'webcam',
  'bottom_case',
] as const;
export type HoverPart = (typeof hoverParts)[number];

export const partLabels: Record<HoverPart, string> = {
  cpu: 'cpu',
  ram: 'ram × 2',
  ssd: 'ssd',
  tpm_chip: 'tpm_chip',
  wifi_module: 'wifi_module',
  cooling: 'heatsink + fan',
  battery: 'battery',
  keyboard: 'keyboard',
  display_panel: 'display_panel',
  webcam: 'webcam',
  bottom_case: 'bottom_case',
};

export interface Skill {
  skill: string;
  description: string;
}

export const skills: Record<HoverPart, Skill> = {
  cpu: { skill: 'Backend · Java · Spring Boot', description: 'REST servisleri, kimlik doğrulama ve iş mantığı.' },
  ram: { skill: 'Mikroservisler · API gateway', description: 'Servisleri ayırmak, trafiği tek kapıdan yönetmek ve sınırlamak.' },
  ssd: { skill: 'Veri katmanı · veritabanı', description: 'Şema tasarımı, parametreli sorgular ve yedekleme.' },
  tpm_chip: { skill: 'Kriptografi · kimlik doğrulama', description: 'Güvenin kökü: anahtar yönetimi, parola saklama ve token tabanlı oturum.' },
  wifi_module: { skill: 'Ağ güvenliği · WAF', description: 'HTTP trafiğini filtrelemek, kural yazmak ve hız sınırlamak.' },
  cooling: { skill: 'Derin öğrenme · görüntü işleme', description: 'Model eğitimi ve görüntü işleme hatları.' },
  battery: { skill: 'SOC izleme · olay müdahalesi', description: 'Logları izlemek, alarmı ayıklamak ve olayı kayda geçirmek.' },
  keyboard: { skill: 'Otomasyon · Python scripting', description: 'Tekrar eden işi betiğe devretmek.' },
  display_panel: { skill: 'Frontend · HTML · CSS · JS', description: 'Kullanıcıya dokunan katman: erişilebilir ve hızlı arayüzler.' },
  webcam: { skill: 'Gizlilik · tehdit modelleme', description: 'Neyin, kimden, neden korunacağını baştan sormak.' },
  bottom_case: { skill: 'Linux · sunucu altyapısı', description: 'Sunucu kurulumu, sertleştirme ve servis yönetimi.' },
};

export interface Project {
  title: string;
  description: string;
  language: string;
  repo?: string;
  detail: string;
}

const project = (title: string, description: string, language: string, repository?: string): Project => ({
  title,
  description,
  language,
  repo: repository && `${links.github}/${repository}`,
  detail: '[AÇIKLAMA]',
});

export const projects: readonly Project[] = [
  project('PentestKEA', 'Sızma testi projesi', 'JavaScript', 'Siberprojem_PentestKEA'),
  project('Port Scanner', 'Web arayüzlü port tarama aracı', 'Java'),
  project('Skolyoz Tespit Aracı', 'Skolyoz tespit aracı', 'Python', 'Skolyozmakine'),
  project('TÜRK-JARVIS', 'Yerli asistan', 'JavaScript'),
  project('Algoritma Soruları', 'C algoritma soruları', 'C', 'Algoritma_Sorulari'),
  project('Web Projesi', 'Web projesi', 'HTML', 'WEB_PROJE'),
];

export const projectsSection = {
  heading: 'Projeler',
  paragraph: 'Şeritteki her kare bir proje.',
  summary: 'Web, siber güvenlik, otomasyon ve görüntü işleme üzerine çalışmalar.',
  head: { title: 'Proje', description: 'Alan / Açıklama', language: 'Dil' },
  privateRepo: 'özel depo',
} as const;

export type LayerPattern = 'rows' | 'columns' | 'diagonal' | 'dots' | 'hatch' | 'bars' | 'bigdots' | 'grid';

export interface SecurityLayer {
  id: string;
  name: string;
  description: string;
  pattern: LayerPattern;
}

export const layers: readonly SecurityLayer[] = [
  { id: 'physical', name: 'Fiziksel', description: 'Donanım, TPM, secure boot', pattern: 'rows' },
  { id: 'network', name: 'Ağ', description: 'Segmentasyon, VLAN, IDS', pattern: 'columns' },
  { id: 'perimeter', name: 'Çevre · WAF', description: 'HTTP filtreleme, rate limit', pattern: 'diagonal' },
  { id: 'endpoint', name: 'Uç nokta', description: 'EDR, sertleştirme', pattern: 'dots' },
  { id: 'application', name: 'Uygulama', description: 'OWASP Top 10, SAST', pattern: 'hatch' },
  { id: 'data', name: 'Veri', description: 'Şifreleme, yedekleme', pattern: 'bars' },
  { id: 'identity', name: 'Kimlik', description: 'MFA, en az yetki', pattern: 'bigdots' },
  { id: 'monitoring', name: 'İzleme · SOC', description: 'SIEM, log, olay müdahalesi', pattern: 'grid' },
];
export const highlightedLayer = 'perimeter';
export const layersSection = {
  heading: 'Katmanlı savunma',
  paragraph: 'Tek bir duvar yetmez. Her katman bir öncekinin kaçırdığını yakalar.',
} as const;

export const scanSection = {
  heading: 'Tarama, analiz, yama',
  steps: ['Ham yakalama', 'Keşif', 'Zafiyet tespiti', 'Yamalandı'],
  finding: '[BULGU] SQL injection · yüksek · /api/login',
  fixed: '[DÜZELTİLDİ] parametreli sorgu',
  description:
    'Örnek bir giriş uç noktası dört aşamada taranır: string birleştirerek kurulan SQL sorgusu bulunur ve parametreli sorguyla yamalanır.',
} as const;

export const scanCode = {
  vulnerable: [
    '@PostMapping("/login")',
    'public Token login(@RequestBody Creds c) {',
    '  // TODO: rate limit',
    '  String q = "SELECT * FROM users "',
    '    + "WHERE u=\'" + c.user() + "\'";',
    '  User u = db.query(q);',
    '  return tokens.issue(u);',
    '}',
  ],
  fixed: [
    '@PostMapping("/login")',
    'public Token login(@RequestBody Creds c) {',
    '  limiter.check(c.user());',
    '  // parametreli sorgu',
    '  User u = repo.findByUsername(c.user());',
    '  verify(c.password(), u);',
    '  return tokens.issue(u, ofMinutes(15));',
    '}',
  ],
  hotLines: [3, 4],
} as const;

export const screenCode = [
  '$ whoami',
  owner.name,
  '$ cat focus.txt',
  'web · siber güvenlik · otomasyon · görüntü işleme',
  '$ ls ~/projects | wc -l',
  String(projects.length),
  '$ ',
] as const;

export const contact = {
  heading: 'ssh me',
  prompt: 'guest@portfolio:~$',
  whoami: `${owner.name} · ${owner.role}`,
} as const;

export interface Keycap {
  label: string;
  width: number;
  command: string;
}

export const keycaps: readonly Keycap[] = [
  { label: 'Esc', width: 0.65, command: 'clear' },
  { label: 'Ctrl', width: 0.8, command: 'help' },
  { label: 'sudo', width: 1, command: 'sudo su' },
  { label: 'Tab', width: 0.75, command: 'skills' },
  { label: 'Enter ⏎', width: 1.35, command: 'contact' },
  { label: 'Alt', width: 0.65, command: 'help' },
  { label: '$_', width: 0.65, command: 'whoami' },
  { label: 'F12', width: 0.65, command: 'projects' },
  { label: '~', width: 0.6, command: 'help' },
  { label: 'root', width: 0.8, command: 'whoami' },
  { label: 'Del', width: 0.65, command: 'clear' },
  { label: '⌘', width: 0.6, command: 'skills' },
  { label: 'ssh', width: 0.8, command: 'contact' },
];

export const terminal = {
  title: 'terminal',
  welcome: 'Komutlar için "help" yazın. Kapatmak için Esc.',
  sudo: 'Bu olay kayda geçirilecek. Şaka, ama yetkin yok.',
  unknown: 'komut bulunamadı:',
  help: [
    'help               bu liste',
    'whoami             ben kimim',
    'skills             yetkinlikler',
    'projects           projeler',
    'open <n>           n numaralı projeye git',
    'contact            iletişim',
    'clear              ekranı temizle',
    'exit               terminali kapat',
  ],
} as const;
