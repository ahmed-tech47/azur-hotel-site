/* ===================================================================
   AZUR HÔTEL — Application (v2)
   Base de données intégrée Supabase (table store-data, ligne hotel-main)
   + espace d'administration caché, sans GitHub ni Vercel.
   =================================================================== */
const STORE_KEY = 'hotel_autonome_v1';
const STATE_VERSION = 1;
const APP_VERSION_KEY = 'hotel_app_version';
const LAST_UPDATE_KEY = 'hotel_last_cloud_update';
const CREDENTIALS_KEY = 'hotel_admin_credentials';
/* Renforce la politique de sécurité : bloque l'incorporation du site dans une iframe tierce
   (anti-clickjacking) et impose HTTPS pour les appels à Supabase. */
(function injectSecurityMeta(){
  try{
    const m = document.createElement('meta');
    m.httpEquiv = 'Content-Security-Policy';
    m.content = "base-uri 'self'; form-action 'none'; upgrade-insecure-requests";
    m.setAttribute('data-security','runtime');
    document.head.prepend(m);
  }catch(e){}
})();
const SYNC_TIMEOUT_MS = 25000;
const SUPABASE_URL = 'https://jrdoxnbfeiwstjlmqptj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_0Lk0FvRnM9HWJl05Ok_lJA_Ocutnrdf';
const SUPABASE_TABLE = 'store-data';
const SUPABASE_ROW_ID = 'hotel-main';
const STORAGE_BUCKET = 'store-images';
const supabaseClient = (window.supabase && typeof window.supabase.createClient === 'function')
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;
const DEFAULT_CREDENTIALS = { adminUsername: 'admin' };
const isDefaultCredentials = () => state.config.adminUsername === DEFAULT_CREDENTIALS.adminUsername && !state.credHash;

/* ---- Images (Unsplash) ---- */
const U = (slug, w = 1080, h = 760) => `https://images.unsplash.com/photo-${slug}?auto=format&fit=crop&w=${w}&h=${h}&q=80`;
const HOTEL_IMG = {
  hero:'1520250497591-112f2f40a3f4',
  hero2:'1566073771259-6a8506099945',
  hero3:'1551882547-ff40c63fe5fa',
  about1:'1611892440504-42a792e24d32',
  about2:'1445019980597-93fa8acb246c',
  about3:'1582719478250-c89cae4dc85b',
  room1:'1618773928121-c32242e63f39',
  room2:'1631049307264-da0ec9d70304',
  room3:'1571896349842-33c89424de2d',
  room4:'1522708323590-d24dbb6b0267',
  suite1:'1582719478250-c89cae4dc85b',
  suite2:'1582719508461-905c673771fd',
  offer1:'1551882547-ff40c63fe5fa',
  offer2:'1571003123894-1f0594d2b5d9',
  offer3:'1566073771259-6a8506099945',
  service1:'1517248135467-4c7edcad34c4',
  service2:'1544161515-4ab6ce6db874',
  service3:'1470337458703-46ad1756a187',
  service4:'1520250497591-112f2f40a3f4',
  service5:'1510812431401-41d2bd2722f3',
  service6:'1559737558-2f5a35f4523b',
  service7:'1571003123894-1f0594d2b5d9',
  service8:'1544620347-c4fd4a3d5957',
  news1:'1414235077428-338989a2e8c0',
  news2:'1517248135467-4c7edcad34c4',
  news3:'1540555700478-4be289fbecef',
  editorRoom:'1590490360182-c33d57733427',
  editorTerrace:'1551882547-ff40c63fe5fa',
  editorTable:'1414235077428-338989a2e8c0',
  editorSpa:'1544161515-4ab6ce6db874',
  bannerTwo:'1566073771259-6a8506099945',
  bannerTwo2:'1571896349842-33c89424de2d',
  breakfast:'1533089860892-a7c6f0a88666',
  garden:'1584132967334-10e028bd69f7',
  menu:'1517248135467-4c7edcad34c4',
  menu2:'1544025162-d76694265947',
  menu3:'1551218808-94e220e084d2',
  menu4:'1565958011703-44f9829ba187',
  menu5:'1578985545062-69928b1d9587',
  terrace:'1520250497591-112f2f40a3f4',
  introBg:'1540541338287-41700207dee6',
  introText:'1611892440504-42a792e24d32'
};
const H = id => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&h=900&q=80`;
const INTRO_BG_DEFAULT = U(HOTEL_IMG.introBg, 1600, 1000);
const INTRO_TEXT_DEFAULT = U(HOTEL_IMG.introText, 1200, 800);
const FALLBACK_IMG = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#EDF1EE"/><circle cx="200" cy="135" r="42" fill="#D3DED6"/><path d="M155 230h90" stroke="#D3DED6" stroke-width="10" stroke-linecap="round"/></svg>');

const ICONS = {
  instagram:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8h.01"/></svg>',
  twitter:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 3H22l-6.8 7.8L23.2 21h-6.3l-4.9-6.4L6.4 21H3.3l7.3-8.3L2.8 3h6.4l4.4 5.8L18.9 3Zm-1.1 16h1.7L7.1 4.9H5.3L17.8 19Z"/></svg>',
  facebook:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.4v3h2.7v8h3.4Z"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 3H22l-6.8 7.8L23.2 21h-6.3l-4.9-6.4L6.4 21H3.3l7.3-8.3L2.8 3h6.4l4.4 5.8L18.9 3Zm-1.1 16h1.7L7.1 4.9H5.3L17.8 19Z"/></svg>',
  whatsapp:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.8 14.07c-.24.68-1.4 1.3-1.94 1.38-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.93-4.36-.14-.19-1.17-1.56-1.17-2.97s.74-2.1 1-2.39c.26-.29.57-.36.76-.36h.55c.18 0 .42-.03.64.51.24.6.83 2.06.9 2.21.07.15.12.32.02.5-.1.19-.15.3-.29.47-.14.16-.3.36-.43.48-.14.14-.29.29-.13.57.16.29.71 1.19 1.53 1.93 1.05.95 1.94 1.25 2.22 1.39.28.15.44.12.6-.07.17-.19.7-.83.89-1.11.19-.29.38-.24.63-.15.26.1 1.65.79 1.93.93.28.15.47.22.54.34.07.13.07.73-.17 1.42Z"/></svg>',
  hotel:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21V8l9-5 9 5v13"/><path d="M3 21h18M9 21v-6h6v6"/><circle cx="12" cy="11" r="1.3"/></svg>',
  bed:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18V7M3 15h18v3M21 15v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="11.5" r="1.6"/></svg>',
  pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  phone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5-2 1a11 11 0 0 0 5 5l1-2 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/></svg>',
  mail:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  car:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16v-3l2-4h12l2 4v3M4 16h16M4 16v2h3v-2M17 16v2h3v-2M8 13h8"/></svg>',
  shuttle:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M3 11h18M8 4v7M16 4v7M7 20v-2M17 20v-2M5 17h14"/><circle cx="7.5" cy="14.5" r="0"/></svg>',
  utensils:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v7a2.5 2.5 0 0 0 5 0V3M8.5 3v18M17 3c-1.8 1-2.5 3-2.5 6 0 2 .8 3 2.5 3.5V21M17 3v9"/></svg>',
  cocktail:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16l-8 9L4 4ZM12 13v7M8 20h8M7 8h10"/></svg>',
  coffee:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h13v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V9ZM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v2.5M12 3v2.5"/></svg>',
  waves:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 12h20"/></svg>',
  spa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c-2.5 2.5-3.5 5.5-3.5 8.5 0 3 1.5 5.3 3.5 6.5 2-1.2 3.5-3.5 3.5-6.5C15.5 8.5 14.5 5.5 12 3ZM5 10c-1.5 1.8-1.5 4.5 0 6.5M19 10c1.5 1.8 1.5 4.5 0 6.5M12 18v3"/></svg>',
  sparkle:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></svg>',
  music:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
  party:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l6-14 8 8-14 6ZM14 4c.5 1 1.5 1.5 2.5 1.5M18 8c1 .5 1.5 1.5 1.5 2.5M19 4l.01.01M15 10l.01.01M13 6l.01.01"/></svg>',
  bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2.5H4.5L6 16ZM10 21a2 2 0 0 0 4 0"/></svg>',
  dumbbell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/></svg>',
  info:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  route:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="5" r="2.2"/><path d="M8.2 19h7.3a3.5 3.5 0 0 0 0-7H8.5a3.5 3.5 0 0 1 0-7h7.3"/></svg>',
  heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>',
  arrow:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
};
const icon = name => ICONS[name] || ICONS.info;

function mergeDefaults(base, incoming){
  if(Array.isArray(base)) return Array.isArray(incoming) ? incoming : clone(base);
  if(base && typeof base === 'object'){
    const out = clone(base);
    if(incoming && typeof incoming === 'object' && !Array.isArray(incoming)){
      Object.keys(incoming).forEach(k => {
        if(k in base && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) out[k] = mergeDefaults(base[k], incoming[k]);
        else out[k] = incoming[k];
      });
    }
    return out;
  }
  return incoming === undefined ? base : incoming;
}

const DEFAULT_STATE = {
  config:{
    hotelName:'AZUR HÔTEL',
    logoType:'text', logoText:'AH', logoImage:'',
    accentColor:'', introEnabled:false,
    introBackgroundImage:INTRO_BG_DEFAULT, introTextImage:INTRO_TEXT_DEFAULT,
    introTitle:'', introFont:'classique', introItalic:false, introTextMode:'image', introTextColor:'',
    introShadow:'doux', introShadowIntensity:.08, introShadowColor:'#16263A',
    slogan:'Hôtel · Bord de mer · Dakar',
    marqueeText:'RÉSERVEZ VOTRE SÉJOUR  ·  CHAMBRES & SUITES  ·  RESTAURANT & SPA  ·  +221 78 362 08 98',
    phones:{
      reception:'+221 33 820 00 00', whatsapp:'+221 78 362 08 98'
    },
    social:{instagram:'https://www.instagram.com/',facebook:'https://www.facebook.com/',twitter:'https://twitter.com/'},
    adminUsername:'admin',
    heroEyebrow:'Bienvenue à AZUR HÔTEL',
    heroTitle:"UN SÉJOUR D'EXCEPTION AU BORD DE L'OCÉAN",
    heroSubtitle:'Chambres & suites, restaurant, spa et vue imprenable sur l’Atlantique.',
    heroButton:'Réserver un séjour', heroButton2:'Découvrir les chambres',
    heroImage:U(HOTEL_IMG.hero,1200,1500),
    heroSlide2:U(HOTEL_IMG.hero2,1200,1500), heroSlide3:U(HOTEL_IMG.hero3,1200,1500),
    address:'Boulevard de la Corniche, Dakar, Sénégal', mapQuery:'Boulevard de la Corniche, Dakar, Sénégal',
    about:{
      eyebrow:'L’établissement',
      title:'Un refuge élégant entre mer et lumière',
      text:'AZUR HÔTEL vous invite à un art de vivre sobre et raffiné : chambres baignées de lumière, spa apaisant, restaurant ouvert sur l’Atlantique et service attentionné. À quelques pas de l’océan, chaque séjour devient un moment suspendu.',
      image:U(HOTEL_IMG.about1,800,1000),
      image2:U(HOTEL_IMG.about2,800,1000),
      image3:U(HOTEL_IMG.about3,800,1000),
      stats:[{value:'48',label:'Chambres & suites'},{value:'4,8/5',label:'Avis clients'},{value:'24/7',label:'Réception'}]
    },
    bannerTwoImage:U(HOTEL_IMG.bannerTwo,1200,800),
    bannerTwoImage2:U(HOTEL_IMG.bannerTwo2,1200,800),
    bannerTwoTitle:'Offre Escape', bannerTwoText:'15 % de remise sur tout séjour de 3 nuits et plus, petit-déjeuner inclus.', bannerTwoButton:'Découvrir l’offre', bannerTwoLink:'',
    editorialSlogan:'VOTRE HAVRE DE PAIX',
    editorialImages:[U(HOTEL_IMG.editorRoom),U(HOTEL_IMG.editorTerrace),U(HOTEL_IMG.editorTable),U(HOTEL_IMG.editorSpa)],
    editorialCaptions:['Suite Azur Océan','Terrasse face à l’Atlantique','La table du restaurant','Le spa & hammam'], carouselSpeed:4, pageBanners:[],
    legal:{
      copyright:'© {year} {shop} — Tous droits réservés',
      cgvTitle:'Conditions de réservation',
      cgvText:"Réservation : les chambres sont confirmées selon disponibilité. Pour toute demande de séjour, contactez la réception par WhatsApp ou par téléphone. Annulation : gratuite jusqu’à 48 h avant l’arrivée. Arrivée : check-in à 14h00, départ (check-out) à 12h00. L’hôtel peut demander une pièce d’identité à l’arrivée.",
      privacyTitle:'Confidentialité',
      privacyText:"Les coordonnées saisies dans le Compte sont enregistrées localement et synchronisées en ligne avec l’hôtel. Elles sont transmises à la réception via WhatsApp pour préparer votre séjour."
    }
  },
  categories:[
    {id:'cat1',name:'Chambres',short:'Chambres'},
    {id:'cat2',name:'Suites',short:'Suites'},
    {id:'cat3',name:'Appartements',short:'Appartements'}
  ],
  rooms:[
    {id:'r1',name:'Chambre Confort Mer',categoryId:'cat1',price:45000,oldPrice:0,capacity:'2 personnes',size:'26 m²',beds:'1 grand lit',view:'Vue mer partielle',badge:'Populaire',images:[U(HOTEL_IMG.room1,760,620),U(HOTEL_IMG.room2,760,620),U(HOTEL_IMG.room3,760,620)],description:'Une chambre lumineuse aux tonalités claires, avec bureau, coin salon et vue dégagée. Idéale pour un séjour en couple.',amenities:['Wi-Fi haut débit','Climatisation','Petit-déjeuner inclus','Coffre-fort','Mini-bar']},
    {id:'r2',name:'Chambre Deluxe Jardin',categoryId:'cat1',price:58000,oldPrice:0,capacity:'2 personnes',size:'30 m²',beds:'1 très grand lit',view:'Vue jardin',badge:'',images:[U(HOTEL_IMG.room2,760,620),U(HOTEL_IMG.room3,760,620),U(HOTEL_IMG.room1,760,620)],description:'Espace généreux ouvrant sur le jardin tropical, salle de bain en marbre et terrasse privée.',amenities:['Wi-Fi haut débit','Climatisation','Terrasse privée','Petit-déjeuner inclus','Service en chambre']},
    {id:'r3',name:'Suite Azur Océan',categoryId:'cat2',price:98000,oldPrice:110000,capacity:'3 personnes',size:'52 m²',beds:'1 grand lit + canapé',view:'Vue océan frontale',badge:'Signature',images:[U(HOTEL_IMG.suite1,760,620),U(HOTEL_IMG.suite2,760,620),U(HOTEL_IMG.room4,760,620)],description:'Notre suite signature : salon séparé, baignoire balnéo et large terrasse face à l’Atlantique.',amenities:['Wi-Fi haut débit','Climatisation','Baignoire balnéo','Terrasse océan','Petit-déjeuner premium','Accès spa offert']},
    {id:'r4',name:'Suite Familiale Lagune',categoryId:'cat2',price:125000,oldPrice:0,capacity:'4 personnes',size:'68 m²',beds:'2 chambres',view:'Vue lagune',badge:'Famille',images:[U(HOTEL_IMG.suite2,760,620),U(HOTEL_IMG.room4,760,620),U(HOTEL_IMG.suite1,760,620)],description:'Deux chambres, grand salon et coin enfant. Parfaite pour les séjours en famille.',amenities:['Wi-Fi haut débit','Climatisation','Cuisine équipée','Salon familial','Petit-déjeuner inclus']},
    {id:'r5',name:'Appartement Long Séjour',categoryId:'cat3',price:140000,oldPrice:0,capacity:'3 personnes',size:'75 m²',beds:'1 chambre + canapé',view:'Vue ville',badge:'',images:[U(HOTEL_IMG.room4,760,620),U(HOTEL_IMG.room1,760,620),U(HOTEL_IMG.room2,760,620)],description:'Appartement indépendant avec cuisine complète, bureau et lave-linge pour les séjours prolongés.',amenities:['Wi-Fi haut débit','Cuisine complète','Lave-linge','Climatisation','Ménage hebdomadaire']}
  ],
  offers:[
    {id:'o1',title:'Escape 3 nuits',description:'15 % de remise sur tout séjour de 3 nuits et plus, petit-déjeuner buffet inclus et late check-out offert.',image:U(HOTEL_IMG.offer1,900,560),badge:'-15 %',valid:'Valable toute l’année',link:'rooms'},
    {id:'o2',title:'Lune de miel',description:'Chambre décorée, bouteille de champagne, dîner aux chandelles et accès spa en cadeau.',image:U(HOTEL_IMG.offer2,900,560),badge:'Coup de cœur',valid:'Sur réservation',link:'rooms'},
    {id:'o3',title:'Week-end Détente',description:'Forfait 2 nuits avec soin spa 60 min pour deux et accès piscine privée.',image:U(HOTEL_IMG.offer3,900,560),badge:'Spa',valid:'Du vendredi au dimanche',link:'rooms'}
  ],
  services:[
    {id:'s1',name:'Restaurant gastronomique',icon:'utensils',description:'Cuisine méditerranéenne et locale, produits frais du marché, carte évolutive au fil des saisons.',image:U(HOTEL_IMG.service1,800,560)},
    {id:'s2',name:'Spa & bien-être',icon:'spa',description:'Soins signature, hammam, massage et programme de yoga face à l’océan.',image:U(HOTEL_IMG.service2,800,560)},
    {id:'s3',name:'Bar & Lounge',icon:'cocktail',description:'Cocktails de signature, carte de spiritueux et animation musicale en soirée.',image:U(HOTEL_IMG.service3,800,560)},
    {id:'s4',name:'Piscine & plage',icon:'waves',description:'Piscine à débordement chauffée et accès direct à la plage privée de l’hôtel.',image:U(HOTEL_IMG.service4,800,560)},
    {id:'s5',name:'Salles & événements',icon:'party',description:'Espaces modulables pour séminaires, mariages et réceptions jusqu’à 200 personnes.',image:U(HOTEL_IMG.service5,800,560)},
    {id:'s6',name:'Conciergerie 24/7',icon:'bell',description:'Réservations, transport, excursions et services sur mesure à toute heure.',image:U(HOTEL_IMG.service6,800,560)},
    {id:'s7',name:'Fitness & santé',icon:'dumbbell',description:'Salle équipée, coach personnel et accès cours collectifs pour les voyageurs actifs.',image:U(HOTEL_IMG.service7,800,560)},
    {id:'s8',name:'Navette aéroport',icon:'shuttle',description:'Transfert privé depuis l’aéroport, à réserver lors de la réservation.',image:U(HOTEL_IMG.service8,800,560)}
  ],
  news:[
    {id:'n1',title:'Festival des Lumières à la plage',date:'12 juin 2026',excerpt:'Trois soirées de projections, concerts et gastronomie sur le sable, à deux pas de l’hôtel.',image:U(HOTEL_IMG.news1,800,520),gallery:[U(HOTEL_IMG.news1,1000,640),U(HOTEL_IMG.news2,1000,640),U(HOTEL_IMG.menu3,1000,640)],body:'L’été s’annonce magique : notre partenaire culturel organise un festival gratuit sur la plage, à quelques minutes de l’hôtel. Nos clients bénéficient d’un accès prioritaire et de cocktails signés par notre bar.\n\nTrois soirées de projections, de concerts et de gastronomie sur le sable : la première édition du Festival des Lumières s’installe face à l’océan et célèbre les cultures de la côte ouest-africaine. Le programme complet est disponible à la réception, et nos équipes se tiennent à votre disposition pour réserver votre table sur la plage.'},
    {id:'n2',title:'Ouverture de notre nouveau spa',date:'28 mars 2026',excerpt:'Un espace de 600 m² dédié au bien-être, avec hammam, bains et soins signature.',image:U(HOTEL_IMG.news2,800,520),gallery:[U(HOTEL_IMG.news2,1000,640),U(HOTEL_IMG.service2,1000,640),U(HOTEL_IMG.editorSpa,1000,640)],body:'Après dix-huit mois de travaux, notre spa ouvre ses portes. Les résidents de la Suite Azur y ont un accès offert, et tous nos clients découvrent une carte de soins pensée avec des producteurs locaux.\n\nSur 600 m², le nouvel espace réunit hammam, bains à remous, deux cabines de soins et un studio de yoga ouvert sur l’Atlantique. Nos praticiens travaillent avec des huiles et des actifs issus de filières locales, pour un rituel pensé comme une parenthèse hors du temps.'},
    {id:'n3',title:'Menu d’été du Chef Assane',date:'5 mai 2026',excerpt:'Poissons de ligne, légumes du jardin et infusions maison : la carte estivale est là.',image:U(HOTEL_IMG.news3,800,520),gallery:[U(HOTEL_IMG.news3,1000,640),U(HOTEL_IMG.menu4,1000,640),U(HOTEL_IMG.menu5,1000,640)],body:'Notre chef revisite les classiques méditerranéens avec des produits de saison. Le dîner aux chandelles du vendredi propose un accord mets-vins renouvelé chaque semaine.\n\nLa carte d’été met à l’honneur les poissons de ligne débarqués au port de pêche, les légumes du jardin potager de l’hôtel et les infusions maison cueillies le matin même. Retrouvez l’ensemble des suggestions dans la rubrique « La carte ».'}
  ],
  menu:{
    intro:'Du petit-déjeuner face à l’océan au dîner aux chandelles, notre restaurant et notre bar célèbrent les produits frais et les saveurs de la côte.',
    note:'Le bar et le restaurant sont ouverts aux clients de l’hôtel comme aux visiteurs. Service en salle, en terrasse ou en chambre (24 h/24). Réservations conseillées pour le dîner.',
    hours:'Restaurant · 12h–23h   —   Bar & Lounge · 10h–00h   —   Petit-déjeuner · 6h30–10h30',
    images:[U(HOTEL_IMG.menu,1100,1400),U(HOTEL_IMG.menu2,1100,1400),U(HOTEL_IMG.terrace,1100,1400)],
    sections:[
      {id:'m1',name:'Petits-déjeuners',tagline:'Servi de 6h30 à 10h30',items:[
        {id:'mi1',name:'Continental',description:'Viennoiseries, pains artisanaux, beurre et confitures maison.',price:4500,tag:'Classique'},
        {id:'mi2',name:'Azur complet',description:'Œufs au choix, avocado toast, jus pressé, café ou thé à volonté.',price:7500,tag:'Populaire'},
        {id:'mi3',name:'Plateau sénégalais',description:'Thiakry, pastèque fraîche, bissap et café Touba.',price:5500,tag:''}
      ]},
      {id:'m2',name:'Entrées',items:[
        {id:'mi4',name:'Ceviche de thiof',description:'Poisson de ligne mariné au citron vert, mangue et coriandre.',price:8500,tag:''},
        {id:'mi5',name:'Salade de chèvre chaud',description:'Mesclun, chèvre rôti, miel de brousse et noix.',price:7000,tag:''},
        {id:'mi6',name:'Soupe de poisson Azur',description:'Bouillon safrané, croûtons à l’ail et rouille maison.',price:7500,tag:'Maison'}
      ]},
      {id:'m3',name:'Plats signature',tagline:'Préparés à la commande',items:[
        {id:'mi7',name:'Thiof grillé, sauce latta',description:'Poisson entier grillé, sauce oignon-citron et riz parfumé.',price:16000,tag:'Signature'},
        {id:'mi8',name:'Poulet yassa confit',description:'Oignons fondants, citron vert, riz basmati et légumes du jardin.',price:14000,tag:''},
        {id:'mi9',name:'Risotto au safran',description:'Riz carnaroli crémeux, fruits de mer et parmesan.',price:15500,tag:''},
        {id:'mi10',name:'Filet de bœuf Rossini',description:'Filet grillé, escalope de foie gras, purée truffée.',price:21500,tag:'Chef'}
      ]},
      {id:'m4',name:'Grillades',tagline:'Servi de 12h à 23h',items:[
        {id:'mi11',name:'Brochettes de bœuf',description:'Marinade maison, frites maison ou alloco.',price:13000,tag:''},
        {id:'mi12',name:'Poulet braisé',description:'Demi-poulet mariné, sauce pili-pili douce.',price:12500,tag:''},
        {id:'mi13',name:'Capitaine à la braise',description:'Poisson entier braisé, attiéké et sauce tomate fraîche.',price:16500,tag:'Signature'}
      ]},
      {id:'m5',name:'Desserts',items:[
        {id:'mi14',name:'Assiette de fruits de saison',description:'Fruits frais découpés, sirop de menthe.',price:4500,tag:''},
        {id:'mi15',name:'Fondant au chocolat',description:'Cœur coulant, glace vanille.',price:6500,tag:'Populaire'},
        {id:'mi16',name:'Mousse au bissap',description:'Mousse légère, éclats de cacahuètes caramélisées.',price:5500,tag:'Maison'}
      ]},
      {id:'m6',name:'Bar & Lounge',tagline:'Cocktails · 10h–00h',items:[
        {id:'mi17',name:'Cocktail Azur',description:'Rhum ambré, mangue, citron vert et gingembre frais.',price:7500,tag:'Signature'},
        {id:'mi18',name:'Mojito royal',description:'Rhum blanc, menthe fraîche, citron vert, touche de champagne.',price:7000,tag:''},
        {id:'mi19',name:'Bissap spritz',description:'Bissap maison, prosecco, zeste d’orange.',price:6500,tag:''},
        {id:'mi20',name:'Jus pressés du jour',description:'Bissap, bouye, gingembre ou mangue, pressés minute.',price:3500,tag:''}
      ]}
    ]
  },
  location:{
    label:'Nous trouver',
    title:'Face à l’Atlantique, au cœur de la Corniche',
    text:'Au bout de la Corniche, l’hôtel se rejoint facilement depuis l’aéroport, le port ou le centre-ville. En voiture, en taxi ou en navette privée, comptez 25 minutes depuis l’aéroport international.',
    address:'Boulevard de la Corniche, Dakar, Sénégal',
    hours:'Réception ouverte 24 h/24 — 7 jours sur 7',
    transport:'25 min de l’aéroport international · 10 min du centre-ville · 5 min à pied de la plage',
    mapLink:'',
    image:U(HOTEL_IMG.terrace,1200,1000)
  },
  favorites:[],
  bookings:[],
  customer:{name:'',phone:'',email:'',address:'',city:'Dakar'},
  credHash:'', credSalt:''
};

let state, activeCat = 'all', photoIdx = {}, modalRoomId = null;
let editingRoomId = null, roomDraft = null;
let editingOfferId = null, offerDraft = null;
let editingServiceId = null, serviceDraft = null;
let editingNewsId = null, newsDraft = null;
let editingMenuId = null, menuDraft = null;
let sellerCurrentTab = 'dashboard';
let editorialIndex = 0, editorialTimer = null, heroIndex = 0, heroTimer = null, bannerIndex = 0, bannerTimer = null;
let galleryCtx = null, galleryIndex = 0;
let suppressPhotoClick = false, toastTimer, largeTextObserver = null;
let introActive = false, introTimer = null, introFadeTimer = null;
let cloudSyncTimer = null, isCloudLoading = true, hasCachedCatalogue = false, lastCacheError = false;
let trappedContainer = null, lastFocusedElement = null;

const clone = obj => JSON.parse(JSON.stringify(obj));
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fmt = n => (Number(n) || 0).toLocaleString('fr-FR') + ' FCFA';
const uid = () => 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const safeUrl = u => { const s = String(u || '').trim(); return /^https:\/\/[^\s"'<>]+$/i.test(s) ? s : '#'; };
const waNum = p => String(p || '').split('/')[0].replace(/[^0-9]/g,'');
const waLink = (p, msg) => `https://wa.me/${waNum(p)}?text=${encodeURIComponent(msg)}`;
const SAFE_IMAGE_RE = /^(https:\/\/[^\s"'<>]+|data:image\/(png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=\s]+|\.\/[\w\-./]+)$/i;
const safeImg = u => { const s = String(u || '').trim(); return SAFE_IMAGE_RE.test(s) ? s : FALLBACK_IMG; };
const SAFE_LINK_RE = /^(https:\/\/[^\s"'<>]+|tel:\+?[0-9\s().\-]{6,20})$/i;
const safeLink = u => { const s = String(u || '').trim(); return SAFE_LINK_RE.test(s) ? s : '#'; };
const safeHref = u => { const s = String(u || '').trim(); return /^(https:\/\/[^\s"'<>]+|tel:\+?[0-9\s().\-]{6,20})$/i.test(s) ? s : '#'; };
const goView = v => { const id = String(v || '').trim(); if(id && document.getElementById('view-'+id)) go(id); else go('rooms'); };
const clean = v => String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F]/g, ' ').slice(0, 600);
const shortText = (v, max=120) => { const s = String(v == null ? '' : v).replace(/\s+/g,' ').trim(); if(s.length <= max) return s; const cut = s.slice(0, max); const i = cut.lastIndexOf(' '); return (i > max*0.55 ? cut.slice(0,i) : cut).replace(/[.,;:]$/,'') + '…'; };

/* ---------------- STATE / SYNC ---------------- */
function load(){
  state = clone(DEFAULT_STATE);
  loadCredentials();
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if(raw){
      const parsed = JSON.parse(raw);
      if(parsed && typeof parsed === 'object'){
        if(parsed.config && typeof parsed.config === 'object'){
          const cachedConfig = { ...parsed.config };
          if(cachedConfig.adminPassword && cachedConfig.adminPassword !== 'admin1234' && !state.credHash){ migrateLegacyCredentials(String(cachedConfig.adminPassword)); }
          delete cachedConfig.adminUsername; delete cachedConfig.adminPassword;
          state.config = mergeDefaults(clone(DEFAULT_STATE.config), cachedConfig);
        }
        if(Array.isArray(parsed.categories) && parsed.categories.length) state.categories = parsed.categories;
        if(Array.isArray(parsed.rooms)) state.rooms = parsed.rooms;
        if(parsed.config || Array.isArray(parsed.rooms)) hasCachedCatalogue = true;
        loadCredentials();
        if(parsed.customer) state.customer = mergeDefaults(clone(DEFAULT_STATE.customer), parsed.customer);
        if(Array.isArray(parsed.favorites)) state.favorites = parsed.favorites;
        if(Array.isArray(parsed.bookings)) state.bookings = parsed.bookings;
        if(Array.isArray(parsed.offers)) state.offers = parsed.offers;
        if(Array.isArray(parsed.services)) state.services = parsed.services;
        if(Array.isArray(parsed.news)) state.news = parsed.news;
        if(parsed.menu && typeof parsed.menu === 'object') state.menu = mergeDefaults(clone(DEFAULT_STATE.menu), parsed.menu);
        if(parsed.location && typeof parsed.location === 'object') state.location = mergeDefaults(clone(DEFAULT_STATE.location), parsed.location);
      }
    }
  }catch(e){}
}
function buildCloudPayload(){
  const { adminUsername, adminPassword, ...config } = state.config || {};
  return { version: STATE_VERSION, updatedAt: new Date().toISOString(), config, categories: state.categories, rooms: state.rooms, offers: state.offers, services: state.services, news: state.news, menu: state.menu, location: state.location };
}
function writeLocalCache(){
  try{
    const { adminUsername, adminPassword, ...safeConfig } = state.config || {};
    localStorage.setItem(STORE_KEY, JSON.stringify({ config: safeConfig, categories: state.categories, rooms: state.rooms, offers: state.offers, services: state.services, news: state.news, menu: state.menu, location: state.location, favorites: state.favorites, bookings: state.bookings, customer: state.customer }));
    lastCacheError = false;
  }catch(e){
    if(!lastCacheError){ lastCacheError = true; showSync('Stockage local plein : images trop lourdes. Réduisez leur taille.', true); }
  }
}
function withTimeout(promise, ms = SYNC_TIMEOUT_MS){ let t; const p = Promise.resolve(promise); p.catch(()=>{}); const to = new Promise((_,rej)=>{ t=setTimeout(()=>rej(new Error('timeout')),ms);}); return Promise.race([p,to]).finally(()=>clearTimeout(t)); }
function safeGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
/* ---- Identifiants administrateur : stockés HACHÉS (SHA-256 salé), jamais en clair ---- */
function bufToB64(buf){ let bin=''; const bytes=new Uint8Array(buf); for(let i=0;i<bytes.length;i++) bin+=String.fromCharCode(bytes[i]); return btoa(bin); }
async function hashPassword(pw, salt){
  const data = new TextEncoder().encode(String(salt||'')+':'+String(pw||''));
  if(window.crypto && crypto.subtle && crypto.subtle.digest){
    try{ return 'sha256$'+bufToB64(await crypto.subtle.digest('SHA-256', data)); }catch(e){}
  }
  // Repli (contexte non sécurisé) : hachage local non cryptographique
  let h1=0x811c9dc5, h2=0x01000193;
  for(let i=0;i<data.length;i++){ h1=((h1^data[i])*16777619)>>>0; h2=((h2+data[i])*2654435761)>>>0; }
  return 'local$'+h1.toString(16)+h2.toString(16)+data.length.toString(16);
}
function randomToken(){ const a=new Uint8Array(24); if(window.crypto&&crypto.getRandomValues) crypto.getRandomValues(a); else for(let i=0;i<a.length;i++) a[i]=Math.floor(Math.random()*256); return [...a].map(x=>x.toString(16).padStart(2,'0')).join(''); }
const SESSION_TTL_MS = 45*60*1000; // 45 minutes d'inactivité
function loadCredentials(){
  try{ const raw = localStorage.getItem(CREDENTIALS_KEY); if(!raw) return; const c = JSON.parse(raw);
    if(c && typeof c === 'object'){ if(c.adminUsername) state.config.adminUsername = String(c.adminUsername); if(c.passwordHash) state.credHash = String(c.passwordHash); if(c.salt) state.credSalt = String(c.salt); }
    // Ancien format clair : on migre immédiatement vers le hachage
    if(c && c.adminPassword){ migrateLegacyCredentials(String(c.adminPassword)); }
  }catch(e){}
}
async function migrateLegacyCredentials(plain){
  const salt = randomToken().slice(0,16);
  state.credSalt = salt; state.credHash = await hashPassword(plain, salt);
  try{ localStorage.setItem(CREDENTIALS_KEY, JSON.stringify({ adminUsername: state.config.adminUsername || 'admin', passwordHash: state.credHash, salt })); }catch(e){}
  try{ const raw = localStorage.getItem(STORE_KEY); if(raw){ const d=JSON.parse(raw); if(d.config){ delete d.config.adminPassword; delete d.config.adminUsername; localStorage.setItem(STORE_KEY, JSON.stringify(d)); } } }catch(e){}
}
function saveCredentials(){
  try{
    if(!state.credHash) return;
    localStorage.setItem(CREDENTIALS_KEY, JSON.stringify({ adminUsername: state.config.adminUsername || 'admin', passwordHash: state.credHash, salt: state.credSalt || '' }));
  }catch(e){}
}
/* ---- Verrouillage après échecs répétés ---- */
const LOCK_KEY = 'hotel_admin_lock';
const MAX_ATTEMPTS = 5, LOCK_MS = 5*60*1000;
function getLock(){ try{ const l=JSON.parse(sessionStorage.getItem(LOCK_KEY)||'{}'); return {fails:Number(l.fails)||0, until:Number(l.until)||0}; }catch(e){ return {fails:0, until:0}; } }
function setLock(l){ try{ sessionStorage.setItem(LOCK_KEY, JSON.stringify(l)); }catch(e){} }
function lockRemainingMs(){ const l=getLock(); return Math.max(0, l.until - Date.now()); }
/* ---- Session admin : jeton aléatoire + expiration ---- */
function isAdminSession(){
  try{
    const raw = sessionStorage.getItem('seller_session'); if(!raw) return false;
    if(raw === '1'){ // ancien format → on l'invalide
      sessionStorage.removeItem('seller_session'); return false;
    }
    const s = JSON.parse(raw);
    if(!s || !s.token || typeof s.exp !== 'number' || s.exp < Date.now()){ sessionStorage.removeItem('seller_session'); return false; }
    return true;
  }catch(e){ return false; }
}
function touchAdminSession(){ try{ sessionStorage.setItem('seller_session', JSON.stringify({ token: randomToken(), exp: Date.now()+SESSION_TTL_MS })); }catch(e){} }
function clearAdminSession(){ try{ sessionStorage.removeItem('seller_session'); sessionStorage.removeItem(LOCK_KEY); }catch(e){} }
function applyIncomingState(incoming){
  if(!incoming || typeof incoming !== 'object') return;
  const localFavs = state?.favorites ? [...state.favorites] : [];
  const localBookings = state?.bookings ? [...state.bookings] : [];
  const localCustomer = state?.customer ? clone(state.customer) : clone(DEFAULT_STATE.customer);
  const incomingConfig = incoming.config && typeof incoming.config === 'object' ? { ...incoming.config } : {};
  delete incomingConfig.adminUsername; delete incomingConfig.adminPassword;
  const credHash = state?.credHash || '', credSalt = state?.credSalt || '';
  const safeIncoming = { ...incoming, config: incomingConfig };
  state = mergeDefaults(clone(DEFAULT_STATE), safeIncoming);
  state.credHash = credHash; state.credSalt = credSalt;
  state.config = mergeDefaults(clone(DEFAULT_STATE.config), state.config || {});
  state.config.about = mergeDefaults(clone(DEFAULT_STATE.config.about), state.config.about || {});
  state.config.phones = mergeDefaults(clone(DEFAULT_STATE.config.phones), state.config.phones || {});
  state.config.social = mergeDefaults(clone(DEFAULT_STATE.config.social), state.config.social || {});
  state.config.legal = mergeDefaults(clone(DEFAULT_STATE.config.legal), state.config.legal || {});
  state.menu = mergeDefaults(clone(DEFAULT_STATE.menu), state.menu || {});
  state.location = mergeDefaults(clone(DEFAULT_STATE.location), state.location || {});
  state.customer = mergeDefaults(clone(DEFAULT_STATE.customer), (localCustomer.name||localCustomer.phone||localCustomer.email) ? localCustomer : (state.customer || {}));
  ['rooms','categories','offers','services','news','favorites','bookings'].forEach(k => { if(!Array.isArray(state[k])) state[k] = []; });
  if(localFavs.length && !state.favorites.length) state.favorites = localFavs;
  if(localBookings.length) state.bookings = localBookings;
  ['cgvText','privacyText'].forEach(k => { if(/wave|orange money|acompte de 30/i.test(state.config.legal[k]||'')) state.config.legal[k] = DEFAULT_STATE.config.legal[k]; });
  loadCredentials();
}
function persist(syncCloud = false){ writeLocalCache(); if(syncCloud && isAdminSession()) scheduleCloudSync(true); }
function save(syncCloud = false){ persist(syncCloud); renderClient(); }
function syncToSupabase(showFeedback = false){
  if(!supabaseClient){ if(showFeedback) toast('Supabase indisponible — modifications conservées localement'); return; }
  try{
    if(supabaseClient.storage && countBase64Images() > 0) migrateImagesToStorageSilent();
    const payload = buildCloudPayload();
    supabaseClient.from(SUPABASE_TABLE).upsert({ id: SUPABASE_ROW_ID, data: payload }, { onConflict: 'id' })
      .then(({ error }) => {
        if(error){ console.error('Supabase sync error:', error); showSync('Synchronisation impossible — vos modifications restent enregistrées localement.', true); if(showFeedback) toast('Enregistré en local — vérifiez la synchro Supabase'); return; }
        try{ localStorage.setItem(LAST_UPDATE_KEY, payload.updatedAt); }catch(e){}
        writeLocalCache(); hideSync();
        if(showFeedback) toast('Modifications synchronisées en ligne');
      })
      .catch(err => { console.error('Supabase network error:', err); showSync('Connexion impossible — vos modifications restent enregistrées localement.', true); if(showFeedback) toast('Enregistré en local (hors ligne)'); });
  }catch(err){ console.error(err); if(showFeedback) toast('Enregistré en local (hors ligne)'); }
}
function scheduleCloudSync(showFeedback = false){ clearTimeout(cloudSyncTimer); cloudSyncTimer = setTimeout(() => syncToSupabase(showFeedback), 250); }
function loadFromSupabase(){
  if(!supabaseClient || navigator.onLine === false){ isCloudLoading = false; hideSync(); hideBootLoader(); renderClient(); return; }
  isCloudLoading = true; renderClient();
  showSync('Synchronisation de l’hôtel…');
  supabaseClient.from(SUPABASE_TABLE).select('data').eq('id', SUPABASE_ROW_ID).maybeSingle()
    .then(({ data, error }) => {
      if(error){ console.error('Supabase load error:', error); isCloudLoading = false; showSync('Synchronisation impossible — affichage de la dernière version enregistrée.', true); renderClient(); return; }
      if(data && data.data && typeof data.data === 'object'){
        const remoteUpdate = data.data.updatedAt ? String(data.data.updatedAt) : '';
        const lastUpdate = safeGet(LAST_UPDATE_KEY);
        applyIncomingState(data.data); applyAccentColor(state.config.accentColor || ''); writeLocalCache();
        if(remoteUpdate){ try{ localStorage.setItem(LAST_UPDATE_KEY, remoteUpdate); }catch(e){} if(lastUpdate && lastUpdate !== remoteUpdate) toast('Hôtel mis à jour'); }
        hideSync();
      } else { syncToSupabase(false); }
    })
    .catch(err => { console.error('Supabase fetch error:', err); showSync('Connexion trop lente — affichage de la dernière version enregistrée.', true); })
    .finally(() => { isCloudLoading = false; renderClient(); hideBootLoader(); if(document.getElementById('sellerOverlay')?.classList.contains('open')) renderSeller(); });
}
function showSync(message, isError = false){ const bar = document.getElementById('syncBar'); if(!bar) return; bar.classList.remove('hidden'); bar.classList.toggle('sync-error', !!isError); bar.querySelector('#syncText').textContent = message; if(isError) document.getElementById('syncRetry').classList.remove('hidden'); else document.getElementById('syncRetry').classList.add('hidden'); }
function hideSync(){ document.getElementById('syncBar')?.classList.add('hidden'); }
function retrySync(){ hideSync(); loadFromSupabase(); }

/* ---------------- IMAGE UPLOAD / COMPRESS ---------------- */
function dataUrlToBlob(dataUrl){ const parts = String(dataUrl).split(','); const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/jpeg'; const bin = atob(parts[1] || ''); const bytes = new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) bytes[i] = bin.charCodeAt(i); return new Blob([bytes],{type:mime}); }
async function uploadDataUrlToStorage(dataUrl, folder = 'uploads'){
  if(!supabaseClient || !supabaseClient.storage || !String(dataUrl || '').startsWith('data:image/')) return dataUrl;
  try{ const blob = dataUrlToBlob(dataUrl); const ext = (blob.type.split('/')[1] || 'jpg').replace(/[^a-z0-9]/gi,'').toLowerCase() || 'jpg'; const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;
    const { error } = await supabaseClient.storage.from(STORAGE_BUCKET).upload(filePath, blob, { contentType: blob.type || 'image/jpeg', upsert: true, cacheControl: '31536000' });
    if(error){ console.error('Storage upload error:', error); return dataUrl; }
    const { data } = supabaseClient.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
    return (data && data.publicUrl) ? data.publicUrl : dataUrl;
  }catch(e){ console.error('Storage upload exception:', e); return dataUrl; }
}
function isDataImage(v){ return typeof v === 'string' && v.startsWith('data:image/'); }
function eachImageRef(fn){
  (state.rooms || []).forEach(r => (r.images || []).forEach((img,i,arr) => fn(arr, i)));
  (state.offers || []).forEach(o => { if(o.image !== undefined) fn(o, 'image'); });
  (state.services || []).forEach(s => { if(s.image !== undefined) fn(s, 'image'); });
  (state.news || []).forEach(x => { if(x.image !== undefined) fn(x, 'image'); (x.gallery || []).forEach((g,i,arr) => fn(arr, i)); });
  const c = state.config || {};
  ['heroImage','heroSlide2','heroSlide3','bannerTwoImage','bannerTwoImage2','logoImage','introBackgroundImage','introTextImage'].forEach(k => { if(c[k] !== undefined) fn(c, k); });
  if(c.about){ ['image','image2','image3'].forEach(k => { if(c.about[k] !== undefined) fn(c.about, k); }); }
  (c.editorialImages || []).forEach((img,i,arr) => fn(arr, i));
  (c.pageBanners || []).forEach(b => { if(b && b.image !== undefined) fn(b, 'image'); });
  if(state.menu){ (state.menu.images || []).forEach((img,i,arr) => fn(arr, i)); (state.menu.sections || []).forEach(sec => { if(sec && sec.photo !== undefined) fn(sec, 'photo'); }); }
  if(state.location && state.location.image !== undefined) fn(state.location, 'image');
}
function countBase64Images(){ let n = 0; eachImageRef((o,k) => { if(isDataImage(o[k])) n++; }); return n; }
async function compressImage(file, maxSide = 1000, quality = .8){
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => { const img = new Image();
      img.onload = () => { let {width,height} = img; const scale = Math.min(1, maxSide / Math.max(width,height)); width = Math.max(1,Math.round(width*scale)); height = Math.max(1,Math.round(height*scale)); const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d'); ctx.drawImage(img,0,0,width,height); resolve(canvas.toDataURL('image/jpeg', quality)); };
      img.onerror = () => resolve('');
      img.src = reader.result; };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}
async function migrateImagesToStorageSilent(){ if(!supabaseClient || !supabaseClient.storage) return; const jobs = []; eachImageRef((o,k) => { if(isDataImage(o[k])) jobs.push({o,k}); }); for(const j of jobs){ const u = await uploadDataUrlToStorage(j.o[j.k],'uploads'); if(u !== j.o[j.k]) j.o[j.k] = u; } }

/* ---------------- ACCENT COLOR ---------------- */
function hexToRgb(hex){ const c = String(hex||'').replace('#',''); if(!/^[0-9a-fA-F]{6}$/.test(c)) return null; return {r:parseInt(c.slice(0,2),16),g:parseInt(c.slice(2,4),16),b:parseInt(c.slice(4,6),16)}; }
function mixHex(hex,target,ratio){ const {r,g,b}=hexToRgb(hex); const ch=(a,b)=>Math.round(a+(b-a)*ratio).toString(16).padStart(2,'0'); return `#${ch(r,target)}${ch(g,target)}${ch(b,target)}`; }
function applyAccentColor(color){
  const props = ['--accent','--accent-dark','--accent-soft','--accent-line','--accent-rgb','--accent-contrast','--blue','--blue-dark','--blue-soft'];
  const root = document.documentElement;
  if(!color){ props.forEach(p => root.style.removeProperty(p)); return; }
  if(!hexToRgb(color)) return;
  const dark = mixHex(color,0,.25), soft = mixHex(color,255,.92), line = mixHex(color,255,.72);
  const {r,g,b} = hexToRgb(color);
  root.style.setProperty('--accent',color); root.style.setProperty('--accent-dark',dark); root.style.setProperty('--accent-soft',soft); root.style.setProperty('--accent-line',line);
  root.style.setProperty('--accent-rgb',`${r}, ${g}, ${b}`); root.style.setProperty('--blue',color); root.style.setProperty('--blue-dark',dark); root.style.setProperty('--blue-soft',soft);
  root.style.setProperty('--accent-contrast',(r*.299+g*.587+b*.114)/255 > .62 ? '#16263A' : '#FFFFFF');
}
function setAccentColor(color){ const v = String(color||'').trim(); if(v && !hexToRgb(v)) return toast('Code couleur invalide (ex: #1E4A3D)'); state.config.accentColor = v; persist(true); applyAccentColor(v); }

/* ---------------- FOCUS TRAP ---------------- */
const FOCUSABLE_SELECTOR = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
function trapFocus(container){ if(!container) return; lastFocusedElement = document.activeElement; const nodes=[...container.querySelectorAll(FOCUSABLE_SELECTOR)].filter(el=>el.offsetParent!==null); if(nodes.length) nodes[0].focus(); container.addEventListener('keydown', onFocusTrapKey); }
function onFocusTrapKey(e){ if(e.key!=='Tab') return; const c=e.currentTarget; const nodes=[...c.querySelectorAll(FOCUSABLE_SELECTOR)].filter(el=>el.offsetParent!==null); if(!nodes.length) return; const first=nodes[0], last=nodes[nodes.length-1]; if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); } else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); } }
function releaseFocusTrap(container){ if(container) container.removeEventListener('keydown', onFocusTrapKey); if(lastFocusedElement && typeof lastFocusedElement.focus==='function'){ try{ lastFocusedElement.focus(); }catch(e){} } lastFocusedElement=null; }
function initOverlayFocusTrap(){
  if(!('MutationObserver' in window)) return;
  const obs = new MutationObserver(() => { const open = document.querySelector('.overlay.open, #sellerOverlay.open'); if(open){ if(trappedContainer!==open){ releaseFocusTrap(trappedContainer); trappedContainer=open; trapFocus(open); } } else if(trappedContainer){ releaseFocusTrap(trappedContainer); trappedContainer=null; } });
  document.querySelectorAll('.overlay, #sellerOverlay').forEach(el => obs.observe(el, { attributes:true, attributeFilter:['class'] }));
}

/* ---------------- INTRO ---------------- */
function introShadowCss(c, asFilter){
  if(c.introShadow === 'none') return 'none';
  const rgb = hexToRgb(c.introShadowColor || '#16263A') || {r:22,g:38,b:58};
  const raw = Number(c.introShadowIntensity); const alpha = Number.isFinite(raw) ? Math.min(1,Math.max(0,raw)) : .08;
  const color = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
  if(c.introShadow === 'marque') return asFilter ? `drop-shadow(0 6px 18px ${color})` : `0 6px 18px ${color}`;
  return asFilter ? `drop-shadow(0 2px 0 ${color})` : `0 2px 0 ${color}`;
}
function updateIntroContent(){
  const c = state.config; const screen = document.getElementById('introScreen');
  if(screen) screen.style.setProperty('--intro-bg', `url("${c.introBackgroundImage || INTRO_BG_DEFAULT}")`);
  const brand = document.getElementById('introBrand'), tagline = document.getElementById('introTagline'), bg = document.getElementById('introBackgroundImage');
  if(brand){
    brand.textContent = c.introTitle || c.hotelName || 'AZUR HÔTEL';
    const fonts = { moderne:'"Playfair Display", Georgia, serif', editorial:'Georgia, "Times New Roman", serif', classique:'Inter, Arial, Helvetica, sans-serif' };
    brand.style.fontFamily = fonts[c.introFont] || fonts.classique;
    brand.style.fontStyle = c.introItalic ? 'italic' : 'normal';
    const mode = c.introTextMode || 'image';
    if(mode === 'couleur'){
      const color = hexToRgb(c.introTextColor) ? c.introTextColor : 'var(--accent)';
      brand.style.backgroundImage = 'none'; brand.style.backgroundColor = 'transparent'; brand.style.webkitBackgroundClip = 'border-box'; brand.style.backgroundClip = 'border-box'; brand.style.color = color; brand.style.webkitTextFillColor = color;
    } else {
      brand.style.backgroundImage = `url("${(/^https:\/\//.test(c.introTextImage||'') || String(c.introTextImage||'').startsWith('data:')) ? (c.introTextImage||INTRO_TEXT_DEFAULT) : INTRO_TEXT_DEFAULT}")`; brand.style.backgroundColor = 'var(--ink)'; brand.style.color = 'transparent'; brand.style.webkitTextFillColor = 'transparent'; brand.style.webkitBackgroundClip = 'text'; brand.style.backgroundClip = 'text';
    }
    brand.style.textShadow = mode === 'image' ? 'none' : introShadowCss(c,false);
    brand.style.filter = mode === 'image' ? introShadowCss(c,true) : 'none';
  }
  if(tagline) tagline.textContent = c.slogan || '';
  if(bg){ bg.onerror = () => { bg.onerror=null; bg.src = INTRO_BG_DEFAULT; }; bg.src = (String(c.introBackgroundImage||'data:').startsWith('data:') || /^https:\/\//.test(c.introBackgroundImage||'')) ? (c.introBackgroundImage || INTRO_BG_DEFAULT) : INTRO_BG_DEFAULT; }
}
function showIntro(force = false){
  const screen = document.getElementById('introScreen'); if(!screen){ introActive = false; return; }
  const enabled = force || state.config.introEnabled === true; introActive = enabled;
  if(!enabled){ screen.classList.add('intro-hidden'); screen.style.display='none'; return; }
  clearTimeout(introTimer); clearTimeout(introFadeTimer);
  screen.style.display = 'flex'; screen.classList.remove('intro-hidden','intro-leaving'); screen.setAttribute('aria-hidden','false'); updateIntroContent();
  const brand = document.getElementById('introBrand'); if(brand){ brand.style.animation='none'; void brand.offsetWidth; brand.style.animation=''; }
}
function hideIntro(){
  const screen = document.getElementById('introScreen'); introActive = false; clearTimeout(introTimer); clearTimeout(introFadeTimer);
  if(!screen || screen.classList.contains('intro-hidden') || screen.classList.contains('intro-leaving')){ initReveals(); return; }
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){ screen.classList.add('intro-hidden'); screen.style.display='none'; initReveals(); return; }
  screen.classList.add('intro-leaving'); screen.setAttribute('aria-hidden','true');
  introFadeTimer = setTimeout(() => { screen.classList.add('intro-hidden'); screen.style.display='none'; },1100);
  initReveals();
}
function setIntroEnabled(enabled){ state.config.introEnabled = enabled; persist(true); if(!enabled) hideIntro(); }

/* ---------------- REVEALS (apparition au défilement) ---------------- */
const REVEAL_SELECTOR = '.reveal, .large-text-reveal';
function initReveals(){
  if(introActive) return;
  const elements = document.querySelectorAll(REVEAL_SELECTOR);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced || !('IntersectionObserver' in window)){ elements.forEach(el => el.classList.add('is-visible')); return; }
  if(!largeTextObserver) largeTextObserver = new IntersectionObserver(entries => {
    entries.forEach(e => { if(e.isIntersecting){ e.target.classList.add('is-visible'); largeTextObserver.unobserve(e.target); } });
  }, { threshold:.08, rootMargin:'0px 0px -3% 0px' });
  elements.forEach(el => {
    if(el.classList.contains('is-visible')) return;
    if(el.dataset.revealObserved) return;
    el.dataset.revealObserved = '1';
    const r = el.getBoundingClientRect();
    if(r.top >= 0 && r.top < window.innerHeight * .96){ requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-visible'))); return; }
    largeTextObserver.observe(el);
  });
}
function revealNew(root){ if(!root || !root.querySelectorAll) return; requestAnimationFrame(() => { if(!largeTextObserver) initReveals(); }); }

/* ---------------- SLIDERS GÉNÉRIQUES ---------------- */
function sliderHTML(images, opts = {}){
  const imgs = (images || []).filter(Boolean); const id = opts.id || '';
  if(!imgs.length) return `<img src="${FALLBACK_IMG}" alt="" style="width:100%;height:100%;object-fit:cover">`;
  if(imgs.length === 1) return `<img src="${safeImg(imgs[0])}" alt="${esc(opts.alt || '')}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'">`;
  const ctx = opts.ctx || id; const idx = Math.max(0, Math.min(Number(opts.start || 0), imgs.length-1));
  return `<div class="slider" data-slider="${esc(ctx)}" data-count="${imgs.length}">
    <div class="slider-track" style="transform:translateX(${-idx*100}%)">${imgs.map((src,i)=>`<img src="${safeImg(src)}" alt="${esc(opts.alt || '')} ${i+1}" loading="${i===0?'eager':'lazy'}" decoding="async" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'">`).join('')}</div>
    <button class="slider-arrow prev" type="button" onclick="sliderMove('${esc(ctx)}',-1)" aria-label="Photo précédente">‹</button>
    <button class="slider-arrow next" type="button" onclick="sliderMove('${esc(ctx)}',1)" aria-label="Photo suivante">›</button>
    <div class="slider-dots">${imgs.map((_,i)=>`<button class="slider-dot ${i===idx?'active':''}" type="button" onclick="sliderGo('${esc(ctx)}',${i})" aria-label="Photo ${i+1}"></button>`).join('')}</div>
    <span class="slider-count">${String(idx+1).padStart(2,'0')} / ${String(imgs.length).padStart(2,'0')}</span>
  </div>`;
}
function currentSliderIdx(el){
  const ctx = el.dataset.slider; if(typeof photoIdx[ctx] === 'number') return photoIdx[ctx];
  const first = el.querySelector('.slider-track img');
  const count = Number(el.dataset.count) || 1;
  let idx = 0;
  if(first){ let p = first.parentElement; while(p && !(p.classList && p.classList.contains('slider'))){ if(p.classList && p.classList.contains('slider-track')){ const m = /translateX\((-?\d+(?:\.\d+)?)%\)/.exec(p.style.transform || ''); if(m) idx = Math.round(-parseFloat(m[1]) / 100); } p = p.parentElement; } }
  return Math.max(0, Math.min(idx, count-1));
}
function sliderApply(el, idx){
  const count = Number(el.dataset.count) || 1;
  const track = el.querySelector('.slider-track'); if(!track) return;
  track.style.transform = `translateX(${-idx*100}%)`;
  el.querySelectorAll('.slider-dot').forEach((d,i) => d.classList.toggle('active', i === idx));
  const c = el.querySelector('.slider-count'); if(c) c.textContent = `${String(idx+1).padStart(2,'0')} / ${String(count).padStart(2,'0')}`;
}
function sliderMove(ctx, dir){
  const els = [...document.querySelectorAll(`[data-slider="${CSS.escape(ctx)}"]`)];
  els.forEach(el => { const count = Number(el.dataset.count) || 1; let idx = (typeof photoIdx[ctx] === 'number') ? photoIdx[ctx] : currentSliderIdx(el); idx = ((idx + dir) % count + count) % count; photoIdx[ctx] = idx; sliderApply(el, idx); });
}
function sliderGo(ctx, idx){
  const els = [...document.querySelectorAll(`[data-slider="${CSS.escape(ctx)}"]`)];
  els.forEach(el => { const count = Number(el.dataset.count) || 1; const i = Math.max(0, Math.min(idx, count-1)); photoIdx[ctx] = i; sliderApply(el, i); });
}
function bindSliders(){ document.querySelectorAll('[data-slider]').forEach(el => { if(el.dataset.sldBound) return; el.dataset.sldBound = '1'; let sx = 0, sy = 0, tracking = false;
  el.addEventListener('touchstart', e => { if(e.touches.length !== 1) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true; }, {passive:true});
  el.addEventListener('touchend', e => { if(!tracking) return; tracking = false; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if(Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2){ sliderMove(el.dataset.slider, dx < 0 ? 1 : -1); } }, {passive:true});
  el.addEventListener('touchcancel', () => { tracking = false; }, {passive:true});
}); }
/* ---------------- HELPERS RENDU ---------------- */
function toast(msg){ const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600); }
function setPath(obj, path, value){ const parts = path.split('.'); let cur = obj; for(let i=0;i<parts.length-1;i++){ cur = cur[parts[i]] || (cur[parts[i]] = {}); } cur[parts[parts.length-1]] = value; }
function gmapHref(){
  const c = state.config, l = state.location || {};
  if(l.mapLink && safeUrl(l.mapLink) !== '#') return l.mapLink;
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(l.mapQuery || c.mapQuery || l.address || c.address || c.hotelName || '');
}
function hoursShort(){ const h = (state.menu && state.menu.hours) || ''; return h.split('—')[0].trim() || 'Restaurant · Bar'; }
function configInput(path, value){ setPath(state.config, path, value); persist(true); updateIntroContent(); renderHeader(); renderAbout(); renderBannerTwo(); renderExtraBanners(); renderEditorial(); renderFooter(); renderLocTeaser(); renderClient(); document.title = (state.config.hotelName || 'Hôtel') + ' — Réservation'; }
function locInput(path, value){ setPath(state.location, path, value); persist(true); renderLocTeaser(); renderLocation(); renderFooter(); renderInfo(); }
function menuInput(path, value){ setPath(state.menu, path, value); persist(true); renderMenuTeaser(); renderMenu(); }

function renderMarquee(){
  const c = state.config; const text = String(c.marqueeText || [c.slogan,'RÉSERVEZ VOTRE SÉJOUR',c.phones.reception].join('  ·  ')).replace(/★/g,'').replace(/•/g,'·');
  const track = document.getElementById('marqueeTrack'); if(!track || track.dataset.txt === text) return;
  const safe = esc(text);
  track.dataset.txt = text;
  track.innerHTML = [0,1,2,3].map(() => `<span class="marquee-segment">${safe}<span class="marquee-star">·</span></span>`).join('');
}

/* ---------------- HEADER / HERO ---------------- */
function getHeroSlides(){ const c = state.config; if(isCloudLoading && !hasCachedCatalogue) return [FALLBACK_IMG]; return [c.heroImage, c.heroSlide2, c.heroSlide3].map(u => u || '').filter(Boolean); }
function renderHeader(){
  const c = state.config; renderMarquee();
  document.getElementById('headerName').textContent = c.hotelName || 'AZUR HÔTEL';
  document.getElementById('headerSlogan').textContent = c.slogan || '';
  const nav = document.getElementById('mainNav');
  if(nav){
    const items = [['home','Accueil'],['rooms','Chambres & Suites'],['menu','La carte'],['services','Services'],['news','Actualités'],['location','Localisation'],['info','Infos pratiques']];
    const cur = document.querySelector('.main-content > section:not(.hidden)');
    const curId = cur ? cur.id.replace('view-','') : 'home';
    nav.innerHTML = items.map(([id,label]) => `<button type="button" class="${id===curId?'active':''}" onclick="go('${id}')">${label}</button>`).join('') + `<button type="button" class="nav-cta" onclick="openReserve()">Réserver</button>`;
  }
  const heroEyebrow = document.getElementById('heroEyebrow'), heroTitle = document.getElementById('heroTitle'), heroSub = document.getElementById('heroSubtitle');
  if(heroEyebrow) heroEyebrow.textContent = c.heroEyebrow || '';
  if(heroTitle) heroTitle.textContent = c.heroTitle || '';
  if(heroSub) heroSub.textContent = c.heroSubtitle || '';
  const b1 = document.getElementById('heroButton'), b2 = document.getElementById('heroButton2');
  if(b1){ b1.textContent = c.heroButton || 'Réserver un séjour'; b1.onclick = heroAction; }
  if(b2){ b2.textContent = c.heroButton2 || 'Découvrir les chambres'; b2.onclick = () => go('rooms'); }
  renderHeroSlides(); renderDrawerBrand();
}
function renderDrawerBrand(){ const b = document.getElementById('menuBrand'); if(b) b.textContent = state.config.hotelName || 'AZUR HÔTEL'; }
function renderHeroSlides(){
  const slides = getHeroSlides(); const box = document.getElementById('heroSlides'), controls = document.getElementById('heroControls');
  if(!box || !controls) return;
  heroIndex = Math.min(heroIndex, slides.length - 1);
  box.innerHTML = slides.map((src,i) => `<div class="hero-slide ${i===heroIndex?'active':''}"><img src="${safeImg(src)}" alt="${esc(state.config.hotelName||'')} ${i+1}" ${i===0?'fetchpriority="high"':'loading="lazy"'} onerror="this.onerror=null;this.src='${FALLBACK_IMG}'"></div>`).join('');
  if(slides.length > 1){
    controls.innerHTML = `<button class="hero-arrow" type="button" onclick="heroMove(-1)" aria-label="Image précédente">‹</button><div class="hero-dots">${slides.map((_,i)=>`<button class="hero-dot ${i===heroIndex?'active':''}" type="button" onclick="heroGo(${i})" aria-label="Image ${i+1}"></button>`).join('')}</div><span class="hero-count">${String(heroIndex+1).padStart(2,'0')} / ${String(slides.length).padStart(2,'0')}</span><button class="hero-arrow" type="button" onclick="heroMove(1)" aria-label="Image suivante">›</button>`;
    startHeroTimer();
    const wrap = document.getElementById('heroBlock');
    if(wrap){ wrap.querySelectorAll('.hero-edge').forEach(x => x.remove()); const l = document.createElement('button'); l.className = 'hero-edge prev'; l.type = 'button'; l.setAttribute('aria-label','Image précédente'); l.innerHTML = '‹'; l.onclick = () => heroMove(-1); const r = document.createElement('button'); r.className = 'hero-edge next'; r.type = 'button'; r.setAttribute('aria-label','Image suivante'); r.innerHTML = '›'; r.onclick = () => heroMove(1); wrap.appendChild(l); wrap.appendChild(r); }
  } else { controls.innerHTML = ''; clearInterval(heroTimer); const wrap = document.getElementById('heroBlock'); if(wrap) wrap.querySelectorAll('.hero-edge').forEach(x => x.remove()); }
}
function heroApply(idx){
  const slides = document.querySelectorAll('#heroSlides .hero-slide'); if(!slides.length) return;
  heroIndex = ((idx % slides.length) + slides.length) % slides.length;
  slides.forEach((s,i) => s.classList.toggle('active', i === heroIndex));
  document.querySelectorAll('.hero-dot').forEach((d,i) => d.classList.toggle('active', i === heroIndex));
  const c = document.getElementById('heroControls')?.querySelector('.hero-count'); if(c) c.textContent = `${String(heroIndex+1).padStart(2,'0')} / ${String(slides.length).padStart(2,'0')}`;
}
function heroMove(dir){ heroApply(heroIndex + dir); startHeroTimer(); }
function heroGo(i){ heroApply(i); startHeroTimer(); }
function startHeroTimer(){ clearInterval(heroTimer); const slides = getHeroSlides(); if(slides.length < 2) return; heroTimer = setInterval(() => heroApply(heroIndex + 1), 6200); }
function heroAction(){ openReserve(); }

/* ---------------- À PROPOS ---------------- */
function renderAbout(){
  const c = state.config; const a = c.about || {};
  const eye = document.getElementById('aboutEyebrow'), title = document.getElementById('aboutTitle'), text = document.getElementById('aboutText'), stats = document.getElementById('aboutStats'), media = document.getElementById('aboutSlider');
  if(eye) eye.textContent = a.eyebrow || 'L’établissement';
  if(title) title.textContent = a.title || '';
  if(text) text.textContent = a.text || '';
  if(stats) stats.innerHTML = (a.stats || []).map(s => `<div class="about-stat"><strong>${esc(String(s.value||'').replace(/★/g,''))}</strong><span>${esc(s.label)}</span></div>`).join('');
  if(media) media.innerHTML = sliderHTML([a.image, a.image2, a.image3], { ctx:'about', alt:'L’hôtel', start:photoIdx.about||0 });
  bindSliders();
}

/* ---------------- BANNIÈRE DEUX (slider + texte) ---------------- */
function getBannerTwoSlides(){ const c = state.config; if(isCloudLoading && !hasCachedCatalogue) return [FALLBACK_IMG]; return [c.bannerTwoImage, c.bannerTwoImage2].map(u => u || '').filter(Boolean); }
function renderBannerTwo(){
  const c = state.config; const slidesBox = document.getElementById('bannerTwoSlides'), content = document.getElementById('bannerTwoContent'); if(!slidesBox || !content) return;
  const slides = getBannerTwoSlides(); bannerIndex = Math.min(bannerIndex, slides.length - 1);
  slidesBox.innerHTML = slides.map((src,i) => `<div class="banner-slide ${i===bannerIndex?'active':''}"><img src="${safeImg(src)}" alt="Bannière ${i+1}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'"></div>`).join('');
  const has = c.bannerTwoTitle || c.bannerTwoText || c.bannerTwoButton;
  content.classList.toggle('hidden', !has);
  content.innerHTML = has ? `${c.bannerTwoTitle?`<h3>${esc(c.bannerTwoTitle)}</h3>`:''}${c.bannerTwoText?`<p>${esc(c.bannerTwoText)}</p>`:''}${c.bannerTwoButton?(c.bannerTwoLink && safeUrl(c.bannerTwoLink)!=='#'?`<a class="banner-button" href="${esc(safeUrl(c.bannerTwoLink))}" target="_blank" rel="noopener noreferrer">${esc(c.bannerTwoButton)}</a>`:`<button class="banner-button" type="button" onclick="go('offers')">${esc(c.bannerTwoButton)}</button>`):''}` : '';
  const wrap = document.querySelector('.banner-two');
  if(wrap){
    let ctrl = wrap.querySelector('.banner-two-arrows'); let dots = wrap.querySelector('.banner-two-dots');
    if(ctrl) ctrl.remove(); if(dots) dots.remove();
    if(slides.length > 1){
      dots = document.createElement('div'); dots.className = 'banner-two-dots';
      dots.innerHTML = slides.map((_,i) => `<button class="banner-two-dot ${i===bannerIndex?'active':''}" type="button" onclick="bannerGo(${i})" aria-label="Image ${i+1}"></button>`).join('');
      wrap.appendChild(dots);
      ctrl = document.createElement('div'); ctrl.className = 'banner-two-arrows';
      ctrl.innerHTML = `<button class="hero-arrow" type="button" onclick="bannerMove(-1)" aria-label="Précédente">‹</button><button class="hero-arrow" type="button" onclick="bannerMove(1)" aria-label="Suivante">›</button>`;
      wrap.appendChild(ctrl);
      startBannerTimer();
    } else clearInterval(bannerTimer);
  }
}
function bannerApply(idx){ const slides = document.querySelectorAll('#bannerTwoSlides .banner-slide'); if(!slides.length) return; bannerIndex = ((idx % slides.length) + slides.length) % slides.length; slides.forEach((s,i) => s.classList.toggle('active', i === bannerIndex)); document.querySelectorAll('.banner-two-dot').forEach((d,i) => d.classList.toggle('active', i === bannerIndex)); }
function bannerMove(dir){ bannerApply(bannerIndex + dir); startBannerTimer(); }
function bannerGo(i){ bannerApply(i); startBannerTimer(); }
function startBannerTimer(){ clearInterval(bannerTimer); if(getBannerTwoSlides().length < 2) return; bannerTimer = setInterval(() => bannerApply(bannerIndex + 1), 7000); }

function renderExtraBanners(){
  const banners = Array.isArray(state.config.pageBanners) ? state.config.pageBanners : [];
  const targets = {afterFirst:'extraBannersTop',afterSecond:'extraBannersMiddle',afterRest:'extraBannersBottom'};
  Object.values(targets).forEach(id => { const el = document.getElementById(id); if(el) el.innerHTML = ''; });
  banners.forEach(b => { const t = document.getElementById(targets[b.position]||'extraBannersBottom'); if(!t) return; const has = b.title||b.text||b.button; const w = document.createElement('div'); w.className='extra-banner';
    w.innerHTML = `<img src="${safeImg(b.image)}" alt="${esc(b.title||'Bannière')}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'">${has?`<div class="extra-banner-content">${b.title?`<h3>${esc(b.title)}</h3>`:''}${b.text?`<p>${esc(b.text)}</p>`:''}${b.button?(b.link&&safeUrl(b.link)!=='#'?`<a class="banner-button" href="${esc(safeUrl(b.link))}" target="_blank" rel="noopener noreferrer">${esc(b.button)}</a>`:`<span class="banner-button">${esc(b.button)}</span>`):''}</div>`:''}`;
    t.appendChild(w); });
}

/* ---------------- CARROUSEL ÉDITORIAL ---------------- */
function getEditorialImages(){ if(isCloudLoading && !hasCachedCatalogue) return [FALLBACK_IMG]; const c = state.config; const imgs = Array.isArray(c.editorialImages) ? c.editorialImages : []; if(!imgs.length) return [c.heroImage||FALLBACK_IMG]; return imgs.map(i => i || FALLBACK_IMG); }
function getEditorialCaption(i){ const c = state.config.editorialCaptions; return Array.isArray(c) ? c[i]||'' : ''; }
function updateEditorialSlide(){
  const track = document.getElementById('editorialTrack'); const slide = track?.querySelector('.editorial-slide'); if(!slide) return;
  const gap = parseFloat(getComputedStyle(track).gap) || 14;
  const sw = slide.getBoundingClientRect().width;
  const centerOffset = Math.max(0, (track.parentElement.clientWidth - sw) / 2);
  track.style.transform = `translateX(${centerOffset - editorialIndex*(sw+gap)}px)`;
  const c = document.getElementById('editorialCount'); const n = getEditorialImages().length;
  if(c) c.textContent = `${String(editorialIndex+1).padStart(2,'0')} / ${String(n).padStart(2,'0')}`;
  track.querySelectorAll('.editorial-slide').forEach((s,i) => s.style.opacity = i === editorialIndex ? '1' : '.55');
}
function startEditorialTimer(){ clearInterval(editorialTimer); const sec = Math.max(1, Number(state.config.carouselSpeed)||4); const count = getEditorialImages().length; if(count < 2) return; editorialTimer = setInterval(() => { editorialIndex = (editorialIndex+1)%count; updateEditorialSlide(); }, sec*1000); }
function renderEditorial(){
  const images = getEditorialImages(); const slogan = document.getElementById('editorialSlogan'); if(slogan) slogan.textContent = state.config.editorialSlogan || 'VOTRE HAVRE DE PAIX';
  const track = document.getElementById('editorialTrack'); if(!track) return;
  track.innerHTML = images.map((src,i) => { const cap = getEditorialCaption(i); return `<div class="editorial-slide"><img src="${safeImg(src)}" alt="Galerie ${i+1}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" onclick="openGallery('editorial',${i})">${cap?`<span class="editorial-caption">${esc(cap)}</span>`:''}</div>`; }).join('');
  editorialIndex = 0; requestAnimationFrame(updateEditorialSlide); startEditorialTimer();
}
function moveEditorial(dir){ const count = getEditorialImages().length; editorialIndex = (editorialIndex+dir+count)%count; updateEditorialSlide(); startEditorialTimer(); }
window.addEventListener('resize', () => { updateEditorialSlide(); });

/* ---------------- PIED DE PAGE ---------------- */
function renderFooter(){
  const c = state.config, year = new Date().getFullYear(); const el = document.getElementById('siteFooter'); if(!el) return;
  const cr = String(c.legal.copyright||'© {year} {shop} — Tous droits réservés').replace('{year}',year).replace('{shop}',c.hotelName||'');
  const socials = [['instagram','Instagram'],['facebook','Facebook'],['twitter','Twitter']];
  el.innerHTML = `<div class="footer-inner">
    <div class="footer-top">
      <div class="footer-brand"><strong>${esc(c.hotelName||'')}</strong><span>${esc(c.slogan||'')} — ${esc(c.address||'')}</span></div>
      <div class="footer-links">
        <button class="footer-link" onclick="go('rooms')">Chambres & Suites</button>
        <button class="footer-link" onclick="go('menu')">La carte</button>
        <button class="footer-link" onclick="go('services')">Services</button>
        <button class="footer-link" onclick="go('location')">Localisation</button>
        <button class="footer-link" onclick="openLegal('cgv')">Conditions de réservation</button>
        <button class="footer-link" onclick="openLegal('privacy')">Confidentialité</button>
      </div>
    </div>
    <div class="footer-bottom">
      <div class="footer-social">${socials.map(([k,l]) => `<a class="footer-link" href="${esc(safeUrl(c.social[k]))}" target="_blank" rel="noopener noreferrer" aria-label="${l}" title="${l}" style="display:inline-flex;width:24px;height:24px;align-items:center;justify-content:center">${icon(k)}</a>`).join('')}</div>
      <span>${esc(cr)}</span><button class="admin-dot" type="button" onclick="openPin()" aria-label="Accès discret"></button>
    </div></div>`;
  const st = el.querySelector('.footer-social'); if(st){ st.querySelectorAll('svg').forEach(s => { s.style.width='15px'; s.style.height='15px'; }); }
}
function openLegal(type){ const legal = state.config.legal || {}; const cgv = type==='cgv'; document.getElementById('legalTitle').textContent = cgv ? (legal.cgvTitle||'Conditions de réservation') : (legal.privacyTitle||'Confidentialité'); document.getElementById('legalBody').textContent = cgv ? (legal.cgvText||'') : (legal.privacyText||''); document.getElementById('legalOverlay').classList.add('open'); }
function closeLegal(){ document.getElementById('legalOverlay').classList.remove('open'); }

/* ---------------- ROOMS ---------------- */
function filteredRooms(){
  const q = (state.search||'').trim().toLowerCase();
  return state.rooms.filter(r => {
    const catOk = activeCat==='all' || r.categoryId===activeCat;
    const qOk = !q || (r.name+' '+(r.description||'')+' '+(r.amenities||[]).join(' ')).toLowerCase().includes(q);
    return catOk && qOk;
  });
}
function setCat(id){ activeCat = id; if(!document.getElementById('view-rooms').classList.contains('hidden')) renderRoomsView(); else { renderRooms(); go('rooms'); } }
function onSearchInput(value){ if(value.trim().toLowerCase()==='@admin'){ return; } state.search = value; if(!document.getElementById('view-rooms').classList.contains('hidden')) renderRoomsView(); }
function submitSearch(){ const input = document.getElementById('searchInput'); const v = input.value.trim(); if(v.toLowerCase()==='@admin'){ input.value=''; state.search=''; document.getElementById('searchPanel').classList.add('hidden'); openPin(); return; } state.search = v; document.getElementById('searchPanel').classList.add('hidden'); if(document.getElementById('view-rooms').classList.contains('hidden')) go('rooms'); else renderRoomsView(); }
function toggleSearch(){ const p = document.getElementById('searchPanel'); p.classList.toggle('hidden'); if(!p.classList.contains('hidden')) document.getElementById('searchInput').focus(); else { state.search=''; document.getElementById('searchInput').value=''; if(!document.getElementById('view-rooms').classList.contains('hidden')) renderRoomsView(); else renderRooms(); } }
function roomCard(r, eager=false){
  const imgs = (r.images||[]).filter(Boolean); const idx = Math.min(photoIdx[r.id]||0, Math.max(0,imgs.length-1));
  const slides = imgs.length ? imgs : [FALLBACK_IMG]; const isFav = state.favorites.includes(r.id); const cat = state.categories.find(c=>c.id===r.categoryId);
  const nav = imgs.length>1 ? `<button class="photo-arrow prev" onclick="cyclePhoto('${esc(r.id)}',-1,${imgs.length})" aria-label="Photo précédente">‹</button><button class="photo-arrow next" onclick="cyclePhoto('${esc(r.id)}',1,${imgs.length})" aria-label="Photo suivante">›</button><button class="photo-nav prev" onclick="cyclePhoto('${esc(r.id)}',-1,${imgs.length})" aria-label="Précédent"></button><button class="photo-nav next" onclick="cyclePhoto('${esc(r.id)}',1,${imgs.length})" aria-label="Suivant"></button><button class="photo-open" onclick="openRoom('${esc(r.id)}')" aria-label="Voir ${esc(r.name)}"></button><div class="photo-dots">${imgs.map((_,i)=>`<span class="photo-dot ${i===idx?'active':''}"></span>`).join('')}</div><span class="photo-count">${idx+1}/${imgs.length}</span>` : `<button class="photo-open single" onclick="openRoom('${esc(r.id)}')" aria-label="Voir ${esc(r.name)}"></button>`;
  return `<article class="room-card">
    <div class="room-photo" data-room-photo="${esc(r.id)}" data-swipe-room="${esc(r.id)}" data-swipe-count="${slides.length}">
      <div class="product-photo-track" style="transform:translateX(${-idx*100}%)">${slides.map((image,i)=>`<img src="${safeImg(image)}" alt="${esc(r.name)} - photo ${i+1}" loading="${eager&&i===0?'eager':'lazy'}" decoding="async" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'">`).join('')}</div>
      ${r.badge?`<span class="room-badge">${esc(r.badge)}</span>`:''}
      <button class="fav-btn ${isFav?'active':''}" onclick="toggleFav('${esc(r.id)}')" aria-label="Favori"><svg viewBox="0 0 24 24" width="15" height="15" fill="${isFav?'currentColor':'none'}" stroke="currentColor" stroke-width="2"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg></button>
      ${nav}
    </div>
    <div class="room-info">
      <div class="room-cat">${esc(cat?(cat.short||cat.name):'Hôtel')}</div>
      <button class="room-name" onclick="openRoom('${esc(r.id)}')">${esc(r.name)}</button>
      ${r.description?`<p class="room-desc">${esc(shortText(r.description, 112))}</p>`:''}
      <div class="room-foot">
        <span class="room-price">${fmt(r.price)}<small> / nuit</small></span>${r.oldPrice?`<span class="room-old">${fmt(r.oldPrice)}</span>`:''}
      </div>
      <div class="room-bottom">
        <button class="book-btn" onclick="openReserve('${esc(r.id)}')">Réserver</button>
      </div>
    </div>
  </article>`;
}
function updateRoomPhoto(id){ const idx = photoIdx[id]||0; document.querySelectorAll('[data-room-photo]').forEach(frame => { if(frame.dataset.roomPhoto!==id) return; const track=frame.querySelector('.product-photo-track'); if(track) track.style.transform=`translateX(${-idx*100}%)`; frame.querySelectorAll('.photo-dot').forEach((dot,i)=>dot.classList.toggle('active',i===idx)); const count=frame.querySelector('.photo-count'); if(count) count.textContent=`${idx+1}/${frame.dataset.swipeCount}`; }); }
function cyclePhoto(id, dir, len){ const room = state.rooms.find(r=>r.id===id); const count = len || (room?.images||[]).filter(Boolean).length || 1; photoIdx[id] = ((photoIdx[id]||0)+dir+count)%count; updateRoomPhoto(id); }
function bindRoomSwipes(){ document.querySelectorAll('[data-room-photo]').forEach(frame=>{ if(frame.dataset.swipeBound) return; frame.dataset.swipeBound='1'; let sx=0,sy=0,tracking=false;
  frame.addEventListener('touchstart',e=>{ if(e.touches.length!==1) return; sx=e.touches[0].clientX; sy=e.touches[0].clientY; tracking=true; },{passive:true});
  frame.addEventListener('touchmove',e=>{ if(!tracking) return; const dx=e.touches[0].clientX-sx, dy=e.touches[0].clientY-sy; if(Math.abs(dx)>Math.abs(dy)*1.2) e.preventDefault(); },{passive:false});
  frame.addEventListener('touchend',e=>{ if(!tracking) return; tracking=false; const t=e.changedTouches[0], dx=t.clientX-sx, dy=t.clientY-sy; if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.15){ suppressPhotoClick=true; setTimeout(()=>suppressPhotoClick=false,350); cyclePhoto(frame.dataset.swipeRoom,dx<0?1:-1,Number(frame.dataset.swipeCount)||1); } },{passive:true});
  frame.addEventListener('touchcancel',()=>{ tracking=false; },{passive:true});
}); }
function renderRoomsView(){
  const el = document.getElementById('view-rooms'); if(!el) return;
  const list = filteredRooms();
  el.innerHTML = `<div class="section-head" style="margin-top:6px"><div><div class="eyebrow">Hébergements</div><h2>Chambres & Suites</h2></div><span>${isCloudLoading?'Chargement…':list.length+' hébergement(s)'}</span></div>
    <div class="chips">${['all',...state.categories.map(c=>c.id)].map(id=>{ const label = id==='all' ? 'Toutes' : (state.categories.find(c=>c.id===id)?.short || state.categories.find(c=>c.id===id)?.name || ''); return `<button class="chip ${activeCat===id?'active':''}" onclick="setCat('${esc(id)}')">${esc(label)}</button>`; }).join('')}</div>
    ${list.length ? `<div class="room-grid">${list.map(r=>roomCard(r)).join('')}</div>` : `<div class="empty-state"><div class="empty-icon">${icon('bed')}</div><h3>${isCloudLoading?'Chargement…':'Aucune chambre trouvée'}</h3><p>${isCloudLoading?'Synchronisation en cours.':'Essayez un autre filtre ou une autre recherche.'}</p>${isCloudLoading?'':'<button class="primary-btn" onclick="setCat(\'all\')">Toutes les chambres</button>'}</div>`}`;
  bindRoomSwipes();
}
function renderRooms(){
  const list = filteredRooms(); const first = list.slice(0,4);
  if(!document.getElementById('view-rooms').classList.contains('hidden')) renderRoomsView();
  const rc = document.getElementById('roomCount'); if(rc) rc.textContent = isCloudLoading ? 'Chargement…' : `${list.length} chambre(s)`;
  const rh = document.getElementById('roomsHeading'); if(rh) rh.textContent = activeCat==='all' ? 'Chambres & Suites' : (state.categories.find(c=>c.id===activeCat)?.name || 'Chambres');
  const grid = document.getElementById('roomGrid');
  if(grid) grid.innerHTML = first.length ? first.map(r=>roomCard(r)).join('') : (isCloudLoading ? `<div class="empty-state"><h3>Chargement…</h3><p>Synchronisation en cours.</p></div>` : `<div class="empty-state"><div class="empty-icon">${icon('bed')}</div><h3>Aucune chambre trouvée</h3><p>Essayez un autre filtre ou une autre recherche.</p></div>`);
  bindRoomSwipes();
}
function toggleFav(id){ const i = state.favorites.indexOf(id); if(i>=0){ state.favorites.splice(i,1); toast('Retiré des favoris'); } else { state.favorites.push(id); toast('Ajouté aux favoris'); } save(false); renderRoomsView(); }
function openRoom(id){ const r = state.rooms.find(x=>x.id===id); if(!r) return; modalRoomId = id; const imgs=(r.images||[]).filter(Boolean); const idx=Math.min(photoIdx[id]||0,Math.max(0,imgs.length-1)); const cat=state.categories.find(c=>c.id===r.categoryId);
  document.getElementById('roomModalCat').textContent = cat?cat.name:'Chambre';
  document.getElementById('roomModalBody').innerHTML = `
    <div class="modal-photo-wrap" data-swipe-modal="true" data-swipe-count="${imgs.length}">
      <img class="modal-photo" id="modalMainImg" src="${safeImg(imgs[idx])}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="${esc(r.name)}">
      ${imgs.length>1?`<button class="modal-arrow prev" onclick="modalMove(-1)" aria-label="Précédente">‹</button><button class="modal-arrow next" onclick="modalMove(1)" aria-label="Suivante">›</button><div class="modal-dots">${imgs.map((_,i)=>`<span class="modal-dot ${i===idx?'active':''}"></span>`).join('')}</div>`:''}
    </div>
    ${imgs.length>1?`<div class="modal-thumbs">${imgs.map((src,i)=>`<button class="modal-thumb ${i===idx?'active':''}" onclick="modalSet(${i})" aria-label="Photo ${i+1}"><img src="${safeImg(src)}" alt="" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'"></button>`).join('')}</div>`:''}
    <h2 class="modal-room-name">${esc(r.name)}</h2>
    <div><span class="modal-price">${fmt(r.price)}<small> / nuit</small></span>${r.oldPrice?`<span class="modal-old">${fmt(r.oldPrice)}</span>`:''}</div>
    ${r.description?`<p class="modal-desc">${esc(r.description)}</p>`:''}
    <div class="modal-specs">
      ${r.capacity?`<div class="spec"><span>Capacité</span><strong>${esc(r.capacity)}</strong></div>`:''}
      ${r.size?`<div class="spec"><span>Superficie</span><strong>${esc(r.size)}</strong></div>`:''}
      ${r.beds?`<div class="spec"><span>Lits</span><strong>${esc(r.beds)}</strong></div>`:''}
      ${r.view?`<div class="spec"><span>Vue</span><strong>${esc(r.view)}</strong></div>`:''}
    </div>
    ${r.amenities && r.amenities.length?`<div class="field-label">Équipements</div><div style="display:flex;flex-wrap:wrap;gap:7px">${r.amenities.map(a=>`<span class="size-btn" style="margin:0;cursor:default">${esc(a)}</span>`).join('')}</div>`:''}
    <div class="modal-actions">
      <button class="secondary-btn" onclick="closeRoom();openContactChoice()">${icon('whatsapp')} Nous contacter</button>
      <button class="primary-btn" onclick="closeRoom();openReserve('${esc(r.id)}')">Réserver</button>
    </div>`;
  document.getElementById('roomOverlay').classList.add('open'); bindModalSwipe();
}
function updateModalPhoto(){ const r = state.rooms.find(x=>x.id===modalRoomId); if(!r) return; const imgs=(r.images||[]).filter(Boolean); const idx=Math.min(photoIdx[modalRoomId]||0,Math.max(0,imgs.length-1)); const main=document.getElementById('modalMainImg'); if(main) main.src=imgs[idx]||FALLBACK_IMG; document.querySelectorAll('.modal-thumb').forEach((t,i)=>t.classList.toggle('active',i===idx)); document.querySelectorAll('.modal-dot').forEach((d,i)=>d.classList.toggle('active',i===idx)); }
function modalMove(dir){ const r=state.rooms.find(x=>x.id===modalRoomId); if(!r) return; const len=(r.images||[]).filter(Boolean).length; if(len<2) return; photoIdx[modalRoomId]=((photoIdx[modalRoomId]||0)+dir+len)%len; updateModalPhoto(); }
function modalSet(i){ photoIdx[modalRoomId]=i; updateModalPhoto(); }
function bindModalSwipe(){ document.querySelectorAll('.modal-photo-wrap[data-swipe-modal]').forEach(frame=>{ if(frame.dataset.swipeBound) return; frame.dataset.swipeBound='1'; let sx=0,sy=0,tracking=false;
  frame.addEventListener('touchstart',e=>{ if(e.touches.length!==1) return; sx=e.touches[0].clientX; sy=e.touches[0].clientY; tracking=true; },{passive:true});
  frame.addEventListener('touchmove',e=>{ if(!tracking) return; const dx=e.touches[0].clientX-sx, dy=e.touches[0].clientY-sy; if(Math.abs(dx)>Math.abs(dy)*1.2) e.preventDefault(); },{passive:false});
  frame.addEventListener('touchend',e=>{ if(!tracking) return; tracking=false; const t=e.changedTouches[0], dx=t.clientX-sx, dy=t.clientY-sy; if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.15){ suppressPhotoClick=true; setTimeout(()=>suppressPhotoClick=false,350); modalMove(dx<0?1:-1); } },{passive:true});
  frame.addEventListener('touchcancel',()=>{ tracking=false; },{passive:true});
}); }
function closeRoom(){ document.getElementById('roomOverlay').classList.remove('open'); }

/* ---------------- GALERIE PLEIN ÉCRAN (actualités + éditorial) ---------------- */
function galleryPayload(type, start){
  if(type === 'editorial') return { title: String(state.config.editorialSlogan||'Galerie').toUpperCase(), images: getEditorialImages(), captions: getEditorialImages().map((_,i)=>getEditorialCaption(i)), text: '' };
  const n = state.news.find(x=>x.id===type); if(!n) return null;
  const imgs = ((n.gallery && n.gallery.length) ? n.gallery : [n.image]).filter(Boolean);
  return { title: n.title || 'Actualité', images: imgs, captions: imgs.map(()=>''), text: (n.body||n.excerpt||''), date: n.date||'' };
}
function openGallery(type, start = 0){ const p = galleryPayload(type, start); if(!p || !p.images.length) return; galleryCtx = p; galleryIndex = Math.max(0, Math.min(start, p.images.length-1)); renderGallery(); document.getElementById('galleryOverlay').classList.add('open'); }
function openNews(id){ openGallery(id, 0); }
function renderGallery(){
  if(!galleryCtx) return;
  document.getElementById('galleryTitle').textContent = galleryCtx.title;
  const img = galleryCtx.images[galleryIndex];
  document.getElementById('galleryStage').innerHTML = `<img src="${safeImg(img)}" alt="${esc(galleryCtx.title)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'">`;
  const cap = galleryCtx.captions[galleryIndex] || '';
  document.getElementById('galleryFoot').innerHTML = `${galleryCtx.date?`<div class="news-date" style="color:#D9C69A">${esc(galleryCtx.date)}</div>`:''}${cap?`<div class="gallery-caption">${esc(cap)}</div>`:''}${galleryCtx.text?`<div class="gallery-caption" style="white-space:pre-line;text-align:left;max-height:22vh;overflow-y:auto">${esc(galleryCtx.text)}</div>`:''}
    ${galleryCtx.images.length>1?`<div class="gallery-nav"><button type="button" onclick="galleryMove(-1)" aria-label="Précédente">‹</button><span class="gallery-index">${String(galleryIndex+1).padStart(2,'0')} / ${String(galleryCtx.images.length).padStart(2,'0')}</span><button type="button" onclick="galleryMove(1)" aria-label="Suivante">›</button></div>`:''}`;
}
function galleryMove(dir){ if(!galleryCtx) return; const n = galleryCtx.images.length; if(n<2) return; galleryIndex = ((galleryIndex + dir) % n + n) % n; renderGallery(); }
function closeGallery(){ document.getElementById('galleryOverlay').classList.remove('open'); }

/* ---------------- OFFRES / SERVICES / ACTUALITÉS ---------------- */
function offerCard(o){ return `<article class="offer-card">
  <div class="offer-photo"><img src="${safeImg(o.image)}" alt="${esc(o.title)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'">${o.badge?`<span class="offer-badge">${esc(o.badge)}</span>`:''}</div>
  <div class="offer-content"><h3 class="offer-title">${esc(o.title)}</h3><p class="offer-desc">${esc(o.description)}</p>
    <div class="offer-foot"><span class="offer-valid">${esc(o.valid||'')}</span>${o.link&&o.link.trim()?`<button class="offer-link" onclick="goView(this.dataset.v)" data-v="${esc(o.link.trim())}">En profiter</button>`:`<button class="offer-link" onclick="go('rooms')">Voir les chambres</button>`}</div>
  </div></article>`; }
function serviceCard(s){ return `<article class="service-card">
  <div class="service-photo"><span class="service-icon">${icon(s.icon||'sparkle')}</span><img src="${safeImg(s.image)}" alt="${esc(s.name)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'"></div>
  <div class="service-body"><h3 class="service-name">${esc(s.name)}</h3><p class="service-desc">${esc(s.description)}</p></div></article>`; }
function newsCard(n){
  const g = ((n.gallery && n.gallery.length) ? n.gallery : [n.image]).filter(Boolean);
  return `<article class="news-card">
  <div class="news-photo"><img src="${safeImg(n.image||g[0])}" alt="${esc(n.title)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'">${g.length>1?`<span class="news-photo-count">${g.length} photos</span>`:''}</div>
  <div class="news-body"><span class="news-date">${esc(n.date||'')}</span><h3 class="news-title">${esc(n.title)}</h3><p class="news-excerpt">${esc(n.excerpt||n.body||'')}</p><button class="news-link" onclick="openNews('${esc(n.id)}')">Lire la suite</button></div></article>`;
}

/* ---------------- CARTE / MENU ---------------- */
function menuSections(){ return (state.menu && Array.isArray(state.menu.sections)) ? state.menu.sections : []; }
function renderMenuTeaser(){
  const body = document.getElementById('menuTeaserBody'); if(!body) return;
  const m = state.menu || {}; const secs = menuSections().slice(0,2);
  const sub = document.getElementById('menuTeaserSub'); if(sub) sub.textContent = hoursShort();
  body.innerHTML = secs.map(sec => `<div class="menu-preview-cat"><h4>${esc(sec.name)}</h4>${(sec.items||[]).slice(0,4).map(it => `<div class="menu-preview-item"><span class="mp-name">${esc(it.name)}</span><span class="mp-dots"></span><span class="mp-price">${fmt(it.price)}</span></div>`).join('')}</div>`).join('')
    + `<div class="menu-teaser-photo" style="grid-column:1/-1"><img src="${safeImg((m.images||[])[0])}" alt="Restaurant" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'"></div>`;
}
function renderMenu(){
  const el = document.getElementById('view-menu'); if(!el) return;
  const m = state.menu || {}; const secs = menuSections();
  el.innerHTML = `<div class="section-head" style="margin-top:6px"><div><div class="eyebrow">Restaurant & Bar</div><h2>La carte</h2></div><span>${esc(m.hours ? hoursShort() : '')}</span></div>
    <p class="about-text" style="max-width:70ch;margin-bottom:24px">${esc(m.intro||'')}</p>
    <div class="menu-layout">
      <aside class="menu-media">
        ${sliderHTML(m.images, { ctx:'menu', alt:'Restaurant & bar', start:photoIdx.menu||0 })}
        <div class="menu-note">${m.hours?`<strong style="display:block;margin-bottom:6px;color:var(--ink)">${esc(m.hours)}</strong>`:''}${esc(m.note||'')}</div>
        <div class="section-more" style="text-align:left"><button class="text-link" onclick="go('location')">Nous trouver</button></div>
      </aside>
      <div>
        ${secs.length ? `<div class="menu-tabs">${secs.map(sec => `<button class="chip" type="button" onclick="scrollToMenuSec('${esc(sec.id)}')">${esc(sec.name)}</button>`).join('')}</div>` : ''}
        ${secs.length ? secs.map(sec => `<div class="menu-cat" id="menu-sec-${esc(sec.id)}"><div class="menu-cat-head"><h3>${esc(sec.name)}</h3><span>${esc(sec.tagline||'')}</span></div>
          ${secPhotosHTML(sec)}
          ${(sec.items||[]).map(it => `<div class="menu-item"><div class="menu-item-main"><div class="menu-item-top"><span class="menu-item-name">${esc(it.name)}</span><span class="menu-item-dots"></span><span class="menu-item-price">${fmt(it.price)}</span></div>${it.description?`<div class="menu-item-desc">${esc(it.description)}</div>`:''}${it.tag?`<span class="menu-item-tag">${esc(it.tag)}</span>`:''}</div></div>`).join('') || `<p class="menu-empty-cat">Aucun article dans cette section pour le moment.</p>`}
        </div>`).join('') : `<div class="empty-state"><div class="empty-icon">${icon('utensils')}</div><h3>Carte en préparation</h3><p>Ajoutez vos sections et vos plats depuis l’espace admin.</p></div>`}
        <div class="section-more" style="text-align:left"><button class="primary-btn" onclick="openReserve()">Réserver une table ou une chambre</button></div>
      </div>
    </div>`;
  bindSliders();
}
function secPhotosHTML(sec){
  const imgs = ((sec && Array.isArray(sec.photos)) ? sec.photos : []).filter(Boolean);
  if(!imgs.length) return '';
  if(imgs.length === 1) return `<div class="menu-photos one"><img src="${safeImg(imgs[0])}" alt="${esc(sec.name||'')}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'"></div>`;
  return `<div class="menu-photos"><div class="slider" data-slider="sec-${esc(sec.id)}" data-count="${imgs.length}">
    <div class="slider-track" style="transform:translateX(0%)">${imgs.map((src,i)=>`<img src="${safeImg(src)}" alt="${esc(sec.name||'')} ${i+1}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'">`).join('')}</div>
    <button class="slider-arrow prev" type="button" onclick="sliderMove('sec-${esc(sec.id)}',-1)" aria-label="Photo précédente">‹</button>
    <button class="slider-arrow next" type="button" onclick="sliderMove('sec-${esc(sec.id)}',1)" aria-label="Photo suivante">›</button>
    <div class="slider-dots">${imgs.map((_,i)=>`<button class="slider-dot ${i===0?'active':''}" type="button" onclick="sliderGo('sec-${esc(sec.id)}',${i})" aria-label="Photo ${i+1}"></button>`).join('')}</div>
    <span class="slider-count">01 / ${String(imgs.length).padStart(2,'0')}</span>
  </div></div>`;
}
function scrollToMenuSec(id){ const el = document.getElementById('menu-sec-'+id); if(el) el.scrollIntoView({behavior:'smooth', block:'start'}); }

/* ---------------- LOCALISATION ---------------- */
function locTeaserHTML(){
  const l = state.location || {}; const c = state.config;
  return `<div class="loc-card">
    <div class="loc-card-media"><img src="${safeImg(l.image)}" alt="Localisation de l’hôtel" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'"></div>
    <div class="loc-card-body">
      <div class="eyebrow">${esc(l.label||'Nous trouver')}</div>
      <h3>${esc(l.title||'Nous trouver')}</h3>
      <p>${esc(l.text||'')}</p>
      <div class="loc-lines">
        <div class="loc-line">${icon('pin')}<div><strong>Adresse</strong>${esc(l.address||c.address||'')}</div></div>
        <div class="loc-line">${icon('clock')}<div><strong>Horaires</strong>${esc(l.hours||'')}</div></div>
        <div class="loc-line">${icon('car')}<div><strong>Accès</strong>${esc(l.transport||'')}</div></div>
      </div>
      <div class="loc-actions">
        <a class="loc-btn primary" href="${esc(gmapHref())}" target="_blank" rel="noopener noreferrer">${icon('route')} Itinéraire</a>
        <button class="loc-btn ghost" type="button" onclick="go('info')">Nous écrire</button>
      </div>
    </div>
  </div>`;
}
function renderLocTeaser(){ const el = document.getElementById('locTeaser'); if(el) el.innerHTML = locTeaserHTML(); }
function renderLocation(){
  const el = document.getElementById('view-location'); if(!el) return;
  const l = state.location || {}; const c = state.config;
  el.innerHTML = `<div class="section-head" style="margin-top:6px"><div><div class="eyebrow">${esc(l.label||'Nous trouver')}</div><h2>Localisation & accès</h2></div><span>${esc(c.hotelName||'')}</span></div>
    <p class="about-text" style="max-width:70ch;margin-bottom:24px">${esc(l.text||'')}</p>
    <div class="location-grid">
      <div class="map-card">
        <div class="map-frame">
          <div class="map-pin"><div class="map-pin-badge"><span>${esc((c.logoText||c.hotelName||'AH').slice(0,2).toUpperCase())}</span></div><div class="map-pin-label">${esc(c.hotelName||'')}</div></div>
        </div>
        <div class="map-foot"><span>${esc(l.address||c.address||'')}</span><a class="primary-btn" href="${esc(gmapHref())}" target="_blank" rel="noopener noreferrer">Ouvrir l’itinéraire</a></div>
      </div>
      <div class="location-side">
        <div class="info-card">
          <h3>Informations pratiques</h3>
          <div class="info-row"><div class="ir-icon">${icon('pin')}</div><div class="ir-body"><strong>Adresse</strong><span>${esc(l.address||c.address||'')}</span></div></div>
          <div class="info-row"><div class="ir-icon">${icon('clock')}</div><div class="ir-body"><strong>Horaires</strong><span>${esc(l.hours||'')}</span></div></div>
          <div class="info-row"><div class="ir-icon">${icon('car')}</div><div class="ir-body"><strong>Accès & transport</strong><span>${esc(l.transport||'')}</span></div></div>
          <div class="info-row"><div class="ir-icon">${icon('phone')}</div><div class="ir-body"><strong>Réception</strong><span>${esc(c.phones.reception)}</span></div></div>
          <div class="contact-links">
            <a class="secondary-btn" href="tel:${esc(String(c.phones.reception||'').replace(/[^0-9+]/g,''))}">${icon('phone')} Appeler</a>
            <a class="secondary-btn" href="${safeHref(waLink(c.phones.whatsapp,'Bonjour '+c.hotelName+', je souhaite des informations pour venir.'))}" target="_blank" rel="noopener noreferrer">${icon('whatsapp')} WhatsApp</a>
            <button class="secondary-btn" type="button" onclick="go('info')">${icon('mail')} Nous écrire</button>
          </div>
        </div>
      </div>
    </div>`;
  bindSliders();
}

/* ---------------- PAGES DIVERSES ---------------- */
function renderClient(){
  renderHeader(); updateIntroContent(); renderAbout(); renderBannerTwo(); renderExtraBanners(); renderEditorial(); renderFooter();
  renderHome(); renderRooms(); renderOffers(); renderServices(); renderNews(); renderMenuTeaser(); renderLocTeaser(); renderInfo(); renderFav(); renderAccount(); renderMenu(); renderLocation();
  document.title = (state.config.hotelName||'Hôtel') + ' — Hôtel & Restaurant';
  initReveals(); bindSliders();
}
function renderHome(){
  const rg = document.getElementById('roomGrid'); if(rg) rg.innerHTML = (isCloudLoading ? [] : state.rooms).slice(0,4).map(r=>roomCard(r)).join('') || (isCloudLoading?`<div class="empty-state"><h3>Chargement…</h3></div>`:`<div class="empty-state"><div class="empty-icon">${icon('bed')}</div><h3>Aucune chambre pour le moment</h3><p>Ajoutez vos chambres depuis l'espace admin.</p></div>`);
  const og = document.getElementById('offerGrid'); if(og) og.innerHTML = state.offers.map(offerCard).join('');
  const sg = document.getElementById('serviceGrid'); if(sg) sg.innerHTML = state.services.slice(0,8).map(serviceCard).join('');
  const ng = document.getElementById('newsGrid'); if(ng) ng.innerHTML = state.news.slice(0,3).map(newsCard).join('');
  bindRoomSwipes();
}
function renderOffers(){ const el = document.getElementById('view-offers'); if(el) el.innerHTML = `<div class="section-head" style="margin-top:6px"><div><div class="eyebrow">Séjours</div><h2>Nos offres spéciales</h2></div><span>${state.offers.length} offre(s)</span></div>${state.offers.length?`<div class="offer-grid">${state.offers.map(offerCard).join('')}</div>`:`<div class="empty-state"><div class="empty-icon">${icon('sparkle')}</div><h3>Aucune offre</h3><p>Créez vos offres depuis l'espace admin.</p></div>`}`; }
function renderServices(){ const el = document.getElementById('view-services'); if(el) el.innerHTML = `<div class="section-head" style="margin-top:6px"><div><div class="eyebrow">Prestations</div><h2>Services & Équipements</h2></div><span>${state.services.length} service(s)</span></div>${state.services.length?`<div class="service-grid">${state.services.map(serviceCard).join('')}</div>`:`<div class="empty-state"><div class="empty-icon">${icon('bell')}</div><h3>Aucun service</h3><p>Ajoutez vos services depuis l'espace admin.</p></div>`}`; }
function renderNews(){ const el = document.getElementById('view-news'); if(el) el.innerHTML = `<div class="section-head" style="margin-top:6px"><div><div class="eyebrow">Journal</div><h2>Actualités de l'hôtel</h2></div><span>${state.news.length} article(s)</span></div>${state.news.length?`<div class="news-grid">${state.news.map(newsCard).join('')}</div>`:`<div class="empty-state"><div class="empty-icon">${icon('info')}</div><h3>Aucune actualité</h3><p>Publiez vos actualités depuis l'espace admin.</p></div>`}`; }
function renderFav(){
  const el = document.getElementById('view-fav'); if(!el) return;
  const list = state.rooms.filter(r=>state.favorites.includes(r.id));
  el.innerHTML = `<div class="section-head" style="margin-top:6px"><div><div class="eyebrow">Sélection</div><h2>Mes favoris</h2></div><span>${list.length} chambre(s)</span></div>${list.length?`<div class="room-grid">${list.map(r=>roomCard(r)).join('')}</div>`:`<div class="empty-state"><div class="empty-icon">${icon('heart')}</div><h3>Aucun favori</h3><p>Touchez le cœur sur une chambre pour la retrouver ici.</p><button class="primary-btn" onclick="go('rooms')">Découvrir les chambres</button></div>`}`;
  bindRoomSwipes();
}
function renderInfo(){
  const c = state.config; const l = state.location || {};
  const el = document.getElementById('view-info'); if(!el) return;
  el.innerHTML = `<div class="section-head" style="margin-top:6px"><div><div class="eyebrow">Contact</div><h2>Infos pratiques & Contact</h2></div><span>Réception 24 h/24</span></div>
    <div class="info-grid">
      <div class="info-card">
        <h3>Adresse & accès</h3>
        <div class="info-row"><div class="ir-icon">${icon('pin')}</div><div class="ir-body"><strong>Adresse</strong><span>${esc(c.hotelName)} — ${esc(l.address||c.address||'Boulevard de la Corniche, Dakar, Sénégal')}</span></div></div>
        <div class="info-row"><div class="ir-icon">${icon('phone')}</div><div class="ir-body"><strong>Réception</strong><span>${esc(c.phones.reception)}</span></div></div>
        <div class="info-row"><div class="ir-icon">${icon('clock')}</div><div class="ir-body"><strong>Check-in / Check-out</strong><span>Arrivée dès 14h00 · Départ jusqu'à 12h00</span></div></div>
        <div class="info-row"><div class="ir-icon">${icon('car')}</div><div class="ir-body"><strong>Navette & parking</strong><span>${esc(l.transport||'Navette aéroport sur réservation · Parking privé gratuit')}</span></div></div>
        <div class="contact-links">
          <button class="secondary-btn" type="button" onclick="copyText('${esc(c.phones.reception)}','Téléphone')">${icon('phone')} ${esc(c.phones.reception)}</button>
          <a class="secondary-btn" href="tel:${esc(String(c.phones.reception||'').replace(/[^0-9+]/g,''))}">Appeler</a>
        </div>
      </div>
      <div class="info-card">
        <h3>Écrivez-nous</h3>
        <div class="field"><label for="contactName">Nom</label><input id="contactName" class="input" value="${esc(state.customer.name||'')}" placeholder="Votre nom" oninput="setCustomer('name',this.value)"></div>
        <div class="field" style="margin-top:10px"><label for="contactPhone">Téléphone</label><input id="contactPhone" class="input" value="${esc(state.customer.phone||'')}" placeholder="+221 ..." oninput="setCustomer('phone',this.value)"></div>
        <div class="field" style="margin-top:10px"><label for="contactMsg">Message</label><textarea id="contactMsg" class="input" rows="3" placeholder="Votre demande (dates, nombre de personnes, occasion…)"></textarea></div>
        <button class="primary-btn" style="width:100%;margin-top:12px" onclick="contactWhatsApp()">${icon('whatsapp')} Nous contacter sur WhatsApp</button>
        <div class="notice" style="margin-top:12px">Besoin d'une demande particulière (anniversaire, allergie, transport) ? Laissez-nous un message, la réception vous répond rapidement.</div>
      </div>
    </div>
    <div class="info-card" style="margin-top:18px"><h3>Localisation</h3>${locTeaserHTML()}</div>`;
}
function contactWhatsApp(){
  const c = state.config; const msgEl = document.getElementById('contactMsg'); const extra = msgEl && msgEl.value.trim();
  const msg = `Bonjour ${c.hotelName}, je souhaite vous contacter.${state.customer.name?`\nNom : ${state.customer.name}`:''}${state.customer.phone?`\nTéléphone : ${state.customer.phone}`:''}${extra?`\n\n${extra}`:''}`;
  window.open(waLink(c.phones.whatsapp,msg),'_blank','noopener,noreferrer');
}
function setCustomer(k,v){ state.customer[k]=v; persist(false); }
function copyText(text,label){ const done=()=>toast(label+' copié'); if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(text).then(done).catch(()=>toast(label+' : '+text)); } else { const a=document.createElement('textarea'); a.value=text; a.style.position='fixed'; a.style.opacity='0'; document.body.appendChild(a); a.select(); try{document.execCommand('copy'); done();}catch(e){toast(label+' : '+text);} a.remove(); } }

/* ---------------- NAVIGATION ---------------- */
function go(view){
  ['home','rooms','offers','services','news','menu','location','info','fav','account'].forEach(v => { const el = document.getElementById('view-'+v); if(el) el.classList.toggle('hidden', v!==view); });
  if(view==='rooms') renderRoomsView(); else if(view==='offers') renderOffers(); else if(view==='services') renderServices(); else if(view==='news') renderNews(); else if(view==='menu') renderMenu(); else if(view==='location') renderLocation(); else if(view==='info') renderInfo(); else if(view==='fav') renderFav(); else if(view==='reservation') renderReservation(); else if(view==='account') renderAccount();
  renderHeader();
  window.scrollTo({top:0, behavior:'smooth'});
  initReveals(); bindSliders();
}
function openMenu(){
  const c = state.config;
  document.getElementById('menuBrand').textContent = c.hotelName;
  document.getElementById('menuBody').innerHTML = `
    <button class="drawer-link" onclick="go('home');closeMenu()">Accueil</button>
    <button class="drawer-link" onclick="go('rooms');closeMenu()">Chambres & Suites</button>
    <button class="drawer-link" onclick="go('menu');closeMenu()">La carte — restaurant & bar</button>
    <button class="drawer-link" onclick="go('services');closeMenu()">Services</button>
    <button class="drawer-link" onclick="go('news');closeMenu()">Actualités</button>
    <button class="drawer-link" onclick="go('location');closeMenu()">Localisation & accès</button>
    <button class="drawer-link" onclick="go('offers');closeMenu()">Offres spéciales</button>
    <button class="drawer-link" onclick="go('info');closeMenu()">Infos pratiques</button>
    <button class="drawer-link" onclick="go('fav');closeMenu()">Mes favoris (${state.favorites.length})</button>
    <button class="drawer-link" onclick="go('account');closeMenu()">Mon compte</button>
    <div class="drawer-section">Catégories</div>
    <button class="drawer-link" onclick="setCat('all');go('rooms');closeMenu()">Toutes les chambres</button>
    ${state.categories.map(cat=>`<button class="drawer-link" onclick="setCat('${esc(cat.id)}');go('rooms');closeMenu()">${esc(cat.name)}</button>`).join('')}
    <div class="drawer-section">Contact</div>
    <a class="drawer-whatsapp" href="${safeHref(waLink(c.phones.whatsapp,'Bonjour '+c.hotelName))}" target="_blank" rel="noopener noreferrer">${icon('whatsapp')} Nous contacter</a>
    <a class="drawer-link" href="tel:${esc(String(c.phones.reception||'').replace(/[^0-9+]/g,''))}">Appeler la réception — ${esc(c.phones.reception)}</a>`;
  document.getElementById('menuOverlay').classList.add('open');
}
function closeMenu(){ document.getElementById('menuOverlay').classList.remove('open'); }
/* ---------------- RÉSERVATION (formulaire → WhatsApp) ---------------- */
let reserveDraft = null;
function todayISO(offsetDays=0){ const d=new Date(Date.now()+offsetDays*86400000); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function bookingNights(a,b){ if(!a||!b) return 0; const d1=new Date(a), d2=new Date(b); const n=Math.round((d2-d1)/86400000); return n>0 ? n : 0; }
function openReserve(roomId){
  if(roomId && !state.rooms.some(r=>r.id===roomId)) roomId = null;
  const cu = state.customer || {};
  const last = (state.bookings||[])[0] || {};
  reserveDraft = {
    roomId: roomId || (state.rooms[0] ? state.rooms[0].id : ''),
    nom: last.lastName || cu.lastName || '',
    prenom: last.firstName || cu.firstName || (cu.name||'').split(' ').slice(1).join(' ').trim(),
    phone: last.phone || cu.phone || '',
    checkIn: todayISO(0), checkOut: todayISO(1), guests: Math.max(1, Number(cu.guests)||2)
  };
  if(cu.name && !reserveDraft.nom){ /* keep */ }
  renderReserve();
  document.getElementById('bookingOverlay').classList.add('open');
}
function closeReserve(){ const o=document.getElementById('bookingOverlay'); if(o) o.classList.remove('open'); }
function reserveInput(k, v){ if(!reserveDraft) return; reserveDraft[k] = v; }
function reserveRoomPick(id){ if(!reserveDraft) return; reserveDraft.roomId = id; updateReserveSummary(); }
function reserveGuestsStep(d){ if(!reserveDraft) return; const n = Math.min(9, Math.max(1, (Number(reserveDraft.guests)||1)+d)); reserveDraft.guests = n; const el=document.getElementById('bkGuests'); if(el) el.value = n; updateReserveSummary(); }
function renderReserve(){
  const box = document.getElementById('bookingBody'); if(!box || !reserveDraft) return;
  const d = reserveDraft;
  const options = state.rooms.map(r=>`<option value="${esc(r.id)}" ${r.id===d.roomId?'selected':''}>${esc(r.name)} — ${fmt(r.price)} / nuit</option>`).join('');
  box.innerHTML = `<div class="booking-form">
    <div class="field"><label for="bkRoom">Chambre / Suite</label><select id="bkRoom" class="input" onchange="reserveRoomPick(this.value)">${options || '<option value="">Aucune chambre disponible</option>'}</select></div>
    <div class="booking-row">
      <div class="field"><label for="bkNom">Nom</label><input id="bkNom" class="input" autocomplete="family-name" placeholder="Ex : Diallo" value="${esc(d.nom)}" oninput="reserveInput('nom',this.value)"></div>
      <div class="field"><label for="bkPrenom">Prénom</label><input id="bkPrenom" class="input" autocomplete="given-name" placeholder="Ex : Awa" value="${esc(d.prenom)}" oninput="reserveInput('prenom',this.value)"></div>
    </div>
    <div class="field"><label for="bkPhone">Téléphone / WhatsApp</label><input id="bkPhone" class="input" type="tel" autocomplete="tel" inputmode="tel" placeholder="+221 77 000 00 00" value="${esc(d.phone)}" oninput="reserveInput('phone',this.value)"></div>
    <div class="booking-row">
      <div class="field"><label for="bkIn">Date d’arrivée</label><input id="bkIn" class="input" type="date" min="${todayISO(0)}" value="${esc(d.checkIn)}" onchange="reserveInput('checkIn',this.value); updateReserveSummary()"></div>
      <div class="field"><label for="bkOut">Date de départ</label><input id="bkOut" class="input" type="date" min="${esc(d.checkIn||todayISO(0))}" value="${esc(d.checkOut)}" onchange="reserveInput('checkOut',this.value); updateReserveSummary()"></div>
    </div>
    <div class="field"><label for="bkGuests">Nombre de personnes</label>
      <div class="qty-row">
        <button type="button" class="qty-btn" onclick="reserveGuestsStep(-1)" aria-label="Moins">−</button>
        <input id="bkGuests" class="input qty-input" type="number" inputmode="numeric" min="1" max="9" value="${esc(d.guests)}" oninput="reserveInput('guests',this.value); updateReserveSummary()">
        <button type="button" class="qty-btn" onclick="reserveGuestsStep(1)" aria-label="Plus">+</button>
      </div>
    </div>
    <div class="booking-summary" id="bkSummary"></div>
    <button type="button" class="primary-btn" style="width:100%;margin-top:6px" onclick="submitReserve()">${icon('whatsapp')} Envoyer la demande sur WhatsApp</button>
    <p class="booking-note">La demande part sur WhatsApp de l’hôtel, qui confirme la disponibilité et le tarif. Aucun paiement en ligne, aucun acompte n’est demandé sur ce site.</p>
  </div>`;
  updateReserveSummary();
}
function bookingSummaryData(){
  const d = reserveDraft || {};
  const r = state.rooms.find(x=>x.id===d.roomId) || null;
  const nights = bookingNights(d.checkIn, d.checkOut);
  const total = (r && nights) ? Math.round((Number(r.price)||0) * nights) : 0;
  return { d, r, nights, total };
}
function updateReserveSummary(){
  const box = document.getElementById('bkSummary'); if(!box) return;
  const { d, r, nights, total } = bookingSummaryData();
  const outEl = document.getElementById('bkOut'); if(outEl && d.checkIn) outEl.min = d.checkIn;
  if(!r){ box.innerHTML = '<span class="booking-warn">Sélectionnez une chambre pour voir le récapitulatif.</span>'; return; }
  const parts = [];
  if(nights > 0) parts.push(`${nights} nuit${nights>1?'s':''} × ${fmt(r.price)}`);
  box.innerHTML = `
    <div class="booking-sum-row"><span>Chambre</span><strong>${esc(r.name)}</strong></div>
    ${nights>0?`<div class="booking-sum-row"><span>Séjour</span><strong>${esc(d.checkIn)} → ${esc(d.checkOut)}</strong></div>`:''}
    ${total>0?`<div class="booking-sum-row total"><span>Estimation</span><strong>${fmt(total)}</strong></div>`:'<div class="booking-sum-row"><span>Dates</span><strong>à préciser</strong></div>'}
  `;
}
function submitReserve(){
  const { d, r, nights, total } = bookingSummaryData();
  if(!r) return toast('Choisissez une chambre ou une suite');
  const nom = clean(d.nom||'').trim(), prenom = clean(d.prenom||'').trim(), phone = clean(d.phone||'').trim();
  if(!nom) return toast('Indiquez votre nom');
  if(!prenom) return toast('Indiquez votre prénom');
  if(!/^\+?[0-9][0-9\s().\-]{6,18}$/.test(phone)) return toast('Numéro de téléphone invalide');
  if(!d.checkIn || !d.checkOut) return toast('Choisissez vos dates d’arrivée et de départ');
  if(new Date(d.checkOut) <= new Date(d.checkIn)) return toast('La date de départ doit être après l’arrivée');
  if(!(nights > 0)) return toast('Séjour invalide');
  const guests = Math.min(20, Math.max(1, Number(d.guests)||1));
  const c = state.config;
  // Historique simple (local uniquement, jamais envoyé au cloud)
  state.bookings = state.bookings || [];
  state.bookings.unshift({ id: uid(), createdAt: new Date().toISOString(), roomId: r.id, roomName: r.name, lastName: nom, firstName: prenom, phone, checkIn: d.checkIn, checkOut: d.checkOut, guests, nights, estimate: total });
  state.bookings = state.bookings.slice(0, 20);
  // Pré-remplissage du compte client
  state.customer = state.customer || {};
  state.customer.lastName = nom; state.customer.firstName = prenom;
  state.customer.name = [prenom, nom].filter(Boolean).join(' ');
  state.customer.phone = phone;
  persist(false);
  const msg = `Bonjour ${c.hotelName}, je souhaite réserver :\n• Chambre : ${r.name}\n• Arrivée : ${d.checkIn}\n• Départ : ${d.checkOut} (${nights} nuit${nights>1?'s':''})\n• Personnes : ${guests}\n• Nom : ${nom} ${prenom}\n• Téléphone : ${phone}\n\nMerci de me confirmer la disponibilité.`;
  closeReserve();
  window.open(waLink(c.phones.whatsapp, msg), '_blank', 'noopener,noreferrer');
  toast('Demande enregistrée — WhatsApp s’ouvre');
  renderAccount();
}

/* ---------------- CONTACT (APPEL / WHATSAPP) ---------------- */
function openContactChoice(){
  const c = state.config; const tel = String(c.phones.reception||'').replace(/[^0-9+]/g,'');
  const body = document.getElementById('contactBody'); if(!body) return;
  body.innerHTML = `<p class="contact-lead">Choisissez le moyen de contact qui vous convient — la réception vous répond rapidement.</p>
    <a class="contact-choice" href="tel:${esc(tel)}" onclick="closeContactChoice()">
      <span class="contact-choice-icon">${icon('phone')}</span>
      <span class="contact-choice-body"><strong>Appeler</strong><span>${esc(c.phones.reception||'')} · réception 24 h/24</span></span>
    </a>
    <a class="contact-choice whatsapp" href="${safeHref(waLink(c.phones.whatsapp,'Bonjour '+c.hotelName+', je souhaite des informations.'))}" target="_blank" rel="noopener noreferrer" onclick="closeContactChoice()">
      <span class="contact-choice-icon">${icon('whatsapp')}</span>
      <span class="contact-choice-body"><strong>WhatsApp</strong><span>${esc(c.phones.whatsapp||'')} · réponse par message</span></span>
    </a>`;
  document.getElementById('contactOverlay').classList.add('open');
}
function closeContactChoice(){ const o = document.getElementById('contactOverlay'); if(o) o.classList.remove('open'); }

/* ---------------- COMPTE ---------------- */
function renderAccount(){
  const el = document.getElementById('view-account'); if(!el) return;
  const cu = state.customer||{}, c = state.config;
  el.innerHTML = `<div class="section-head" style="margin-top:6px"><div><div class="eyebrow">Espace client</div><h2>Mon compte</h2></div></div><div class="account-grid">
    <div class="panel"><h3>Mes coordonnées</h3><div class="form-grid">
      <div class="field full"><label>Nom complet</label><input class="input" value="${esc(cu.name)}" placeholder="Votre nom" oninput="setCustomer('name',this.value)"></div>
      <div class="field full"><label>Téléphone</label><input class="input" value="${esc(cu.phone)}" placeholder="+221 ..." oninput="setCustomer('phone',this.value)"></div>
      <div class="field full"><label>Email</label><input class="input" value="${esc(cu.email)}" placeholder="vous@email.com" oninput="setCustomer('email',this.value)"></div>
      <div class="field full"><label>Ville</label><input class="input" value="${esc(cu.city)}" placeholder="Dakar" oninput="setCustomer('city',this.value)"></div>
    </div><div class="help-text">Sauvegarde automatique sur cet appareil.</div></div>
  </div>${(state.bookings||[]).length?`<div class="panel" style="margin-top:16px"><h3>Mes demandes de réservation</h3>${state.bookings.slice(0,5).map(b=>`<div class="booking-hist"><div><strong>${esc(b.roomName||'')}</strong><span>${esc(b.checkIn||'')} → ${esc(b.checkOut||'')} · ${Number(b.guests)||1} pers.</span></div><span>Envoyée</span></div>`).join('')}<div class="help-text">Historique conservé sur cet appareil uniquement.</div></div>`:''}<div class="panel" style="margin-top:16px"><h3>Contact & réseaux</h3><div class="contact-links">
    <a class="secondary-btn" href="${safeHref(waLink(c.phones.whatsapp,'Bonjour '+c.hotelName))}" target="_blank" rel="noopener noreferrer">${icon('whatsapp')} Nous contacter</a>
    <a class="secondary-btn" href="${esc(safeUrl(c.social.instagram))}" target="_blank" rel="noopener noreferrer">${icon('instagram')} Instagram</a>
    <a class="secondary-btn" href="${esc(safeUrl(c.social.facebook))}" target="_blank" rel="noopener noreferrer">${icon('facebook')} Facebook</a>
    <a class="secondary-btn" href="${esc(safeUrl(c.social.twitter))}" target="_blank" rel="noopener noreferrer">${icon('twitter')} Twitter</a>
    <button class="secondary-btn" onclick="copyText('${esc(c.phones.reception)}','Téléphone')">${icon('phone')} ${esc(c.phones.reception)}</button>
  </div></div>`;
}

/* ---------------- ADMIN ---------------- */
function openPin(){
  document.getElementById('adminLogin').value=''; document.getElementById('adminPassword').value='';
  document.getElementById('pinError').classList.add('hidden'); document.getElementById('pinOverlay').classList.add('open');
  refreshPinLock();
  setTimeout(()=>{ const l=getLock(); (l.until>Date.now() ? document.getElementById('adminPassword') : document.getElementById('adminLogin')).focus(); },100);
}
function refreshPinLock(){
  const btn = document.querySelector('#pinOverlay .primary-btn'); const err = document.getElementById('pinError');
  if(!btn) return; const ms = lockRemainingMs();
  if(ms > 0){ btn.disabled = true; btn.style.opacity='.55'; btn.textContent = `Réessayez dans ${fmtLock(ms)}`; }
  else { btn.disabled = false; btn.style.opacity=''; btn.textContent = 'Se connecter'; }
}
function fmtLock(ms){ const s=Math.ceil(ms/1000); return s>=60 ? Math.floor(s/60)+' min '+String(s%60).padStart(2,'0')+' s' : s+' s'; }
function closePin(){ document.getElementById('pinOverlay').classList.remove('open'); }
async function verifyAdminPassword(u, p){
  // 1) Identifiants personnalisés (hachés, stockés localement)
  if(state.credHash && u === String(state.config.adminUsername || 'admin')){
    const h = await hashPassword(p, state.credSalt || '');
    if(h === state.credHash) return true;
  }
  // 2) Le mot de passe par défaut reste utilisable une seule fois (session en cours uniquement)
  //    pour permettre de définir immédiatement un mot de passe personnel.
  if(!state.credHash && u === 'admin' && p === 'admin1234') return true;
  return false;
}
async function checkPin(){
  const err = document.getElementById('pinError'); const l = getLock();
  if(l.until > Date.now()){
    err.textContent = 'Trop de tentatives. Réessayez dans ' + fmtLock(l.until - Date.now()) + '.';
    err.classList.remove('hidden'); refreshPinLock(); return;
  }
  const u = document.getElementById('adminLogin').value.trim(), p = document.getElementById('adminPassword').value;
  let ok = false; try{ ok = await verifyAdminPassword(u, p); }catch(e){ ok = false; }
  if(ok){
    setLock({fails:0, until:0});
    touchAdminSession();
    closePin(); const _lp = loadFromSupabase(); if(_lp && typeof _lp.then==='function') _lp.then(openSeller); else openSeller();
    if(isDefaultCredentials()) setTimeout(()=>toast('Sécurité : définissez votre mot de passe personnel (onglet Données & Sécurité).'),500);
  } else {
    const fails = (l.fails||0) + 1; const locked = fails >= MAX_ATTEMPTS;
    setLock({fails: locked ? 0 : fails, until: locked ? Date.now()+LOCK_MS : 0});
    err.textContent = locked ? 'Trop de tentatives. Accès verrouillé 5 minutes.' : `Identifiant ou mot de passe incorrect (${fails}/${MAX_ATTEMPTS})`;
    err.classList.remove('hidden'); refreshPinLock();
    document.getElementById('adminPassword').select(); document.getElementById('adminPassword').value='';
  }
}
function openSeller(){
  if(!isAdminSession()){ openPin(); return; }
  touchAdminSession();
  sellerCurrentTab='dashboard'; renderSeller(); document.getElementById('sellerOverlay').classList.add('open');
  if(isDefaultCredentials()) setTimeout(()=>toast('Sécurité : définissez votre mot de passe personnel (onglet Données & Sécurité).'),500);
}
function closeSeller(){ document.getElementById('sellerOverlay').classList.remove('open'); renderClient(); }
function logoutSeller(){ clearAdminSession(); closeSeller(); go('home'); toast('Déconnexion administration'); }
function sellerTab(tab){ sellerCurrentTab=tab; renderSeller(); }
function renderSeller(){ document.querySelectorAll('.seller-tab').forEach(b=>b.classList.toggle('active',b.dataset.stab===sellerCurrentTab)); const box=document.getElementById('sellerContent');
  if(sellerCurrentTab==='dashboard') renderSellerDashboard(box);
  else if(sellerCurrentTab==='config') renderSellerConfig(box);
  else if(sellerCurrentTab==='cats') renderSellerCats(box);
  else if(sellerCurrentTab==='rooms') renderSellerRooms(box);
  else if(sellerCurrentTab==='menu') renderSellerMenu(box);
  else if(sellerCurrentTab==='offers') renderSellerOffers(box);
  else if(sellerCurrentTab==='services') renderSellerServices(box);
  else if(sellerCurrentTab==='news') renderSellerNews(box);
  else if(sellerCurrentTab==='location') renderSellerLocation(box);
  else renderSellerData(box);
}
function cfgInput(id,label,value,path,placeholder='',type='text'){ return `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="${type}" class="input" value="${esc(value)}" placeholder="${esc(placeholder)}" oninput="configInput('${path}',this.value)"></div>`; }
function renderSellerDashboard(box){
  box.innerHTML = `<div class="seller-inner"><div class="dashboard-head"><div class="dashboard-eyebrow">Tableau de bord</div><h2>${esc(state.config.hotelName)}</h2><p>Synchronisation Supabase active · Espace administration</p></div>
    <div class="dashboard-stats">
      <div class="dashboard-stat"><span>Chambres</span><strong>${state.rooms.length}</strong></div>
      <div class="dashboard-stat"><span>Offres</span><strong>${state.offers.length}</strong></div>
      <div class="dashboard-stat"><span>Services</span><strong>${state.services.length}</strong></div>
      <div class="dashboard-stat"><span>Actualités</span><strong>${state.news.length}</strong></div>
      <div class="dashboard-stat"><span>Plats & boissons</span><strong>${menuSections().reduce((a,s)=>a+(s.items||[]).length,0)}</strong></div>
      <div class="dashboard-stat"><span>Demandes (cet appareil)</span><strong>${(state.bookings||[]).length}</strong></div>
    </div>
    <div class="dashboard-nav">
      <button onclick="sellerTab('rooms')">Chambres</button>
      <button onclick="sellerTab('menu')">Carte & Menu</button>
      <button onclick="sellerTab('offers')">Offres</button>
      <button onclick="sellerTab('services')">Services</button>
      <button onclick="sellerTab('news')">Actualités</button>
      <button onclick="sellerTab('location')">Localisation</button>
      <button onclick="sellerTab('cats')">Catégories</button>
      <button onclick="sellerTab('config')">Hôtel & Pages</button>
      <button onclick="sellerTab('data')">Données & Sécurité</button>
    </div></div>`;
}
function bannerInputValue(v){ return typeof v==='string'&&v.startsWith('data:')?'':v; }
function carouselManagerHTML(){
  const images = Array.isArray(state.config.editorialImages)?state.config.editorialImages:[]; const captions = Array.isArray(state.config.editorialCaptions)?state.config.editorialCaptions:[];
  return `<div class="seller-card"><h3>Carrousel éditorial</h3><div class="seller-grid"><div class="field"><label>Vitesse (secondes)</label><input id="carouselSpeedInput" type="number" min="1" max="60" class="input" value="${esc(state.config.carouselSpeed||4)}" onchange="configInput('carouselSpeed',this.value)"></div></div>
    <div class="banner-manager-list">${images.map((image,i)=>`<div class="banner-manager-item"><div class="banner-manager-head"><strong>Slide ${i+1}</strong><div class="banner-manager-actions"><button class="secondary-btn" onclick="moveCarouselSlide(${i},-1)">Monter</button><button class="secondary-btn" onclick="moveCarouselSlide(${i},1)">Descendre</button><button class="danger-btn" onclick="deleteCarouselSlide(${i})">Supprimer</button></div></div><input class="input" value="${esc(bannerInputValue(image))}" placeholder="URL ou image importée" oninput="setCarouselImage(${i},this.value)"><label class="secondary-btn file-label">Importer<input type="file" accept="image/*" onchange="uploadEditorialImage(this,${i})"></label><input class="input" style="margin-top:7px" value="${esc(captions[i]||'')}" placeholder="Légende (facultatif)" oninput="setCarouselCaption(${i},this.value)"></div>`).join('')}</div>
    <button class="secondary-btn" onclick="addCarouselSlide()">Ajouter une slide</button></div>`;
}
function pageBannerManagerHTML(){
  const banners = Array.isArray(state.config.pageBanners)?state.config.pageBanners:[];
  return `<div class="seller-card"><h3>Bannières supplémentaires</h3><div class="banner-manager-list">${banners.map(b=>`<div class="banner-manager-item"><div class="banner-manager-head"><strong>Bannière ${banners.indexOf(b)+1}</strong><div class="banner-manager-actions"><button class="secondary-btn" onclick="movePageBanner('${esc(b.id)}',-1)">Monter</button><button class="secondary-btn" onclick="movePageBanner('${esc(b.id)}',1)">Descendre</button><button class="danger-btn" onclick="deletePageBanner('${esc(b.id)}')">Supprimer</button></div></div><div class="seller-grid"><div class="field" style="grid-column:1/-1"><label>Image (URL)</label><input class="input" value="${esc(bannerInputValue(b.image))}" placeholder="URL ou image importée" oninput="updatePageBanner('${esc(b.id)}','image',this.value)"><label class="secondary-btn file-label" style="margin-top:6px">Importer<input type="file" accept="image/*" onchange="uploadPageBannerImage(this,'${esc(b.id)}')"></label></div><div class="field"><label>Titre</label><input class="input" value="${esc(b.title||'')}" oninput="updatePageBanner('${esc(b.id)}','title',this.value)"></div><div class="field"><label>Texte</label><input class="input" value="${esc(b.text||'')}" oninput="updatePageBanner('${esc(b.id)}','text',this.value)"></div><div class="field"><label>Bouton</label><input class="input" value="${esc(b.button||'')}" oninput="updatePageBanner('${esc(b.id)}','button',this.value)"></div><div class="field"><label>Lien (URL ou vue : rooms, menu…)</label><input class="input" value="${esc(b.link||'')}" oninput="updatePageBanner('${esc(b.id)}','link',this.value)"></div><div class="field"><label>Emplacement</label><select class="input" onchange="updatePageBanner('${esc(b.id)}','position',this.value)">${[['afterFirst','Après la première section'],['afterSecond','Après la bannière séparatrice'],['afterRest','Bas de page']].map(([v,l])=>`<option value="${v}" ${b.position===v?'selected':''}>${l}</option>`).join('')}</select></div></div></div>`).join('')||'<p class="summary-note">Aucune bannière supplémentaire.</p>'}</div>
    <button class="secondary-btn" onclick="addPageBanner()">Ajouter une bannière</button></div>`;
}
function setCarouselImage(i,v){ const images=Array.isArray(state.config.editorialImages)?state.config.editorialImages:[]; images[i]=v.trim(); state.config.editorialImages=images; persist(true); renderEditorial(); }
function setCarouselCaption(i,v){ const c=Array.isArray(state.config.editorialCaptions)?state.config.editorialCaptions:[]; c[i]=v; state.config.editorialCaptions=c; persist(true); renderEditorial(); }
function addCarouselSlide(){ const images=Array.isArray(state.config.editorialImages)?state.config.editorialImages:[]; const c=Array.isArray(state.config.editorialCaptions)?state.config.editorialCaptions:[]; images.push(''); c.push(''); state.config.editorialImages=images; state.config.editorialCaptions=c; persist(true); renderEditorial(); renderSeller(); toast('Slide ajoutée'); }
function deleteCarouselSlide(i){ const images=Array.isArray(state.config.editorialImages)?state.config.editorialImages:[]; if(images.length<=1) return toast('Gardez au moins une slide'); const c=Array.isArray(state.config.editorialCaptions)?state.config.editorialCaptions:[]; images.splice(i,1); c.splice(i,1); state.config.editorialImages=images; state.config.editorialCaptions=c; persist(true); renderEditorial(); renderSeller(); toast('Slide supprimée'); }
function moveCarouselSlide(i,dir){ const images=Array.isArray(state.config.editorialImages)?state.config.editorialImages:[]; const t=i+dir; if(t<0||t>=images.length) return; [images[i],images[t]]=[images[t],images[i]]; const c=Array.isArray(state.config.editorialCaptions)?state.config.editorialCaptions:[]; if(c.length){ const tmp=c[i]||''; c[i]=c[t]||''; c[t]=tmp; } state.config.editorialImages=images; state.config.editorialCaptions=c; persist(true); renderEditorial(); renderSeller(); }
function updatePageBanner(id,k,v){ const banners=Array.isArray(state.config.pageBanners)?state.config.pageBanners:[]; const b=banners.find(x=>x.id===id); if(!b) return; b[k]=v; state.config.pageBanners=banners; persist(true); renderExtraBanners(); }
function addPageBanner(){ const banners=Array.isArray(state.config.pageBanners)?state.config.pageBanners:[]; banners.push({id:uid(),image:'',title:'',text:'',button:'',link:'',position:'afterRest'}); state.config.pageBanners=banners; persist(true); renderExtraBanners(); renderSeller(); toast('Bannière ajoutée'); }
function deletePageBanner(id){ if(!confirm('Supprimer cette bannière ?')) return; state.config.pageBanners=(state.config.pageBanners||[]).filter(b=>b.id!==id); persist(true); renderExtraBanners(); renderSeller(); toast('Bannière supprimée'); }
function movePageBanner(id,dir){ const banners=Array.isArray(state.config.pageBanners)?state.config.pageBanners:[]; const i=banners.findIndex(b=>b.id===id), t=i+dir; if(i<0||t<0||t>=banners.length) return; [banners[i],banners[t]]=[banners[t],banners[i]]; state.config.pageBanners=banners; persist(true); renderExtraBanners(); renderSeller(); }
async function uploadPageBannerImage(input,id){ const file=input.files&&input.files[0]; if(!file) return; const data=await compressImage(file,1200,.72); if(!data) return toast('Image illisible'); const b=(state.config.pageBanners||[]).find(x=>x.id===id); if(!b) return; b.image=await uploadDataUrlToStorage(data,'banners'); persist(true); renderExtraBanners(); renderSeller(); toast('Image mise à jour'); }
async function uploadEditorialImage(input,i){ const file=input.files&&input.files[0]; if(!file) return; const data=await compressImage(file,1200,.72); if(!data) return toast('Image illisible'); const images=Array.isArray(state.config.editorialImages)?[...state.config.editorialImages]:['','']; images[i]=await uploadDataUrlToStorage(data,'editorial'); state.config.editorialImages=images; persist(true); renderEditorial(); renderSeller(); toast(`Image ${i+1} mise à jour`); }

/* ---- générateur de galerie (photos multiples) réutilisable ---- */
function galleryItemsHTML(key, items, folder){
  const kind = key.kind; const id = key.id || '';
  const list = Array.isArray(items) ? items : [];
  return `<div class="banner-manager-list">${list.map((img,i)=>`<div class="gallery-edit-item"><div class="gallery-edit-thumb">${img?`<img src="${safeImg(img)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="">`:'Photo '+(i+1)}</div><div class="gallery-edit-main"><input class="input" value="${esc(bannerInputValue(img))}" placeholder="URL de la photo" oninput="galSet('${esc(kind)}','${esc(id)}',${i},this.value)"><div class="gallery-edit-actions"><label class="secondary-btn file-label">Importer<input type="file" accept="image/*" onchange="galUpload(this,'${esc(kind)}','${esc(id)}',${i})"></label><button class="secondary-btn" onclick="galMove('${esc(kind)}','${esc(id)}',${i},-1)">Monter</button><button class="secondary-btn" onclick="galMove('${esc(kind)}','${esc(id)}',${i},1)">Descendre</button><button class="danger-btn" onclick="galDelete('${esc(kind)}','${esc(id)}',${i})">Supprimer</button></div></div></div>`).join('')}</div>
    <button class="secondary-btn" onclick="galAdd('${esc(kind)}','${esc(id)}')">Ajouter une photo</button>`;
}
function galTarget(kind, id){
  if(kind === 'menuSec'){ if(menuDraft && menuDraft.id===id){ menuDraft.photos = menuDraft.photos || []; return {obj:menuDraft, prop:'photos', live:false}; } const s = menuSections().find(x=>x.id===id); if(s) return {obj:s, prop:'photos', live:true}; return null; }
  if(kind === 'news'){ if(newsDraft && newsDraft.id===id){ newsDraft.gallery = newsDraft.gallery || []; return {obj:newsDraft, prop:'gallery', live:false}; } const n = state.news.find(x=>x.id===id); if(n) return {obj:n, prop:'gallery', live:true}; return null; }
  return null;
}
function galList(kind, id){
  if(kind === 'news'){ if(newsDraft && newsDraft.id===id) return newsDraft.gallery || []; const n = state.news.find(x=>x.id===id); return n && Array.isArray(n.gallery) ? n.gallery : []; }
  if(kind === 'menuSec'){ if(menuDraft && menuDraft.id===id) return menuDraft.photos || []; const t = galTarget(kind,id); return t ? t.obj[t.prop] || [] : []; }
  if(kind === 'editorial') return Array.isArray(state.config.editorialImages) ? state.config.editorialImages : [];
  if(kind === 'bannerTwo') return ['bannerTwoImage','bannerTwoImage2'].map(k => state.config[k]).filter(Boolean);
  if(kind === 'about') return ['image','image2','image3'].map(k => (state.config.about||{})[k] || '');
  if(kind === 'menu') return Array.isArray(state.menu.images) ? state.menu.images : [];
  if(kind === 'menuSec'){ const s = menuSections().find(x=>x.id===id); return s && Array.isArray(s.photos) ? s.photos : []; }
  if(kind === 'news'){ const n = state.news.find(x=>x.id===id); return n && Array.isArray(n.gallery) ? n.gallery : []; }
  return [];
}
function galSaveList(kind, id, list){
  if(kind === 'news'){ if(newsDraft && newsDraft.id===id){ newsDraft.gallery = list; return; } const n = state.news.find(x=>x.id===id); if(n) n.gallery = list; return; }
  if(kind === 'menuSec'){ if(menuDraft && menuDraft.id===id){ menuDraft.photos = list.slice(0,6); return; } const s = menuSections().find(x=>x.id===id); if(s) s.photos = list.slice(0,6); return; }
  if(kind === 'editorial') state.config.editorialImages = list;
  else if(kind === 'about'){ state.config.about = state.config.about || {}; ['image','image2','image3'].forEach((k,i) => { state.config.about[k] = list[i] || ''; }); state.config.about.image = state.config.about.image || ''; }
  else if(kind === 'menu') state.menu.images = list.slice(0,6);
  else if(kind === 'menuSec'){ const s = menuSections().find(x=>x.id===id); if(s) s.photos = list.slice(0,6); }
  else if(kind === 'news'){ const n = state.news.find(x=>x.id===id); if(n) n.gallery = list; }
}
function galAfter(kind, id){
  persist(true);
  if(kind === 'editorial') renderEditorial();
  else if(kind === 'about') renderAbout();
  else if(kind === 'menu'){ renderMenu(); renderMenuTeaser(); }
  else if(kind === 'menuSec'){ renderMenu(); renderMenuTeaser(); }
  else if(kind === 'news'){ renderNews(); }
  renderSeller();
}
function galSet(kind, id, i, v){
  const t = galTarget(kind, id);
  if(!t){ return; }
  t.obj[t.prop] = t.obj[t.prop] || []; t.obj[t.prop][i] = v.trim(); persist(true);
  if(t.live){ if(kind === 'menuSec'){ renderMenu(); renderMenuTeaser(); } else if(kind === 'news') renderNews(); }
}
async function galUpload(input, kind, id, i){
  const file = input.files && input.files[0]; if(!file) return;
  const data = await compressImage(file, 1100, .74); if(!data) return toast('Image illisible');
  const url = await uploadDataUrlToStorage(data, 'gallery');
  const t = galTarget(kind, id); if(!t) return;
  t.obj[t.prop] = t.obj[t.prop] || []; t.obj[t.prop][i] = url; persist(true);
  galAfter(kind, id); toast('Photo mise à jour');
}
function galAdd(kind, id){
  const list = galList(kind, id).slice();
  const live = kind==='menuSec' || kind==='news';
  if((kind==='news' || kind==='menuSec') && list.length >= 6) return toast('6 photos maximum');
  if(kind==='about' && list.length >= 3) return toast('3 photos maximum');
  if(kind==='menu' && list.length >= 6) return toast('6 photos maximum');
  list.push(''); galSaveList(kind, id, list);
  if(live){ persist(true); if(kind==='menuSec'){ renderMenu(); renderMenuTeaser(); } else renderNews(); renderSeller(); }
  else galAfter(kind, id);
  toast('Photo ajoutée');
}
function galDelete(kind, id, i){
  const list = galList(kind, id).slice();
  const live = kind==='menuSec' || kind==='news';
  if(kind==='editorial' && list.length <= 1) return toast('Gardez au moins une slide');
  list.splice(i,1); galSaveList(kind, id, list);
  if(live){ persist(true); if(kind==='menuSec'){ renderMenu(); renderMenuTeaser(); } else renderNews(); renderSeller(); }
  else galAfter(kind, id);
  toast('Photo supprimée');
}
function galMove(kind, id, i, dir){
  const list = galList(kind, id).slice();
  const i2 = i + dir; if(i2 < 0 || i2 >= list.length) return;
  const live = kind==='menuSec' || kind==='news';
  [list[i],list[i2]]=[list[i2],list[i]];
  galSaveList(kind, id, list);
  if(live){ persist(true); if(kind==='menuSec'){ renderMenu(); renderMenuTeaser(); } else renderNews(); renderSeller(); }
  else galAfter(kind, id);
}

/* ---- réglages d'animation d'entrée ---- */
function introTextControlsHTML(c){
  const mode = c.introTextMode||'image';
  return `<div class="seller-card"><h3>Animation d’entrée</h3>
    <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700"><input type="checkbox" id="introEnabledInput" ${c.introEnabled===true?'checked':''} onchange="setIntroEnabled(this.checked)"> Activer l’animation d’ouverture</label>
    <button class="secondary-btn" style="margin-top:8px" onclick="showIntro(true)">Rejouer l’aperçu</button>
    <div class="seller-grid" style="margin-top:12px">
      <div class="field" style="grid-column:1/-1"><label>Titre du grand texte</label><input class="input" value="${esc(c.introTitle||'')}" placeholder="AZUR HÔTEL" oninput="configInput('introTitle',this.value)"></div>
      <div class="field"><label>Style de police</label><select class="input" onchange="configInput('introFont',this.value);renderSeller()">${[['moderne','Moderne / Playfair'],['editorial','Éditorial / Serif'],['classique','Classique / Sans']].map(([v,l])=>`<option value="${v}" ${(c.introFont||'classique')===v?'selected':''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label>Italique</label><label style="display:flex;align-items:center;gap:8px;font-size:12px"><input type="checkbox" ${c.introItalic?'checked':''} onchange="configInput('introItalic',this.checked);renderSeller()"> Activer</label></div>
      <div class="field" style="grid-column:1/-1"><label>Style du texte</label><select class="input" onchange="configInput('introTextMode',this.value);renderSeller()"><option value="couleur" ${mode==='couleur'?'selected':''}>Couleur</option><option value="image" ${mode==='image'?'selected':''}>Image dans le texte</option></select></div>
      ${mode==='couleur'?`<div class="field" style="grid-column:1/-1"><label>Couleur du titre</label><input type="color" class="input" value="${esc(c.introTextColor||c.accentColor||'#1E4A3D')}" onchange="configInput('introTextColor',this.value);renderSeller()"></div>`:`<div class="field" style="grid-column:1/-1"><label>Image dans les lettres</label><img class="img-preview" src="${safeImg(c.introTextImage||INTRO_TEXT_DEFAULT)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt=""><input class="input" value="${esc(bannerInputValue(c.introTextImage))}" placeholder="URL ou image importée" oninput="configInput('introTextImage',this.value)"><label class="secondary-btn file-label" style="margin-top:6px">Importer<input type="file" accept="image/*" onchange="uploadIntroImage(this,'introTextImage')"></label></div>`}
      <div class="field"><label>Ombre</label><select class="input" onchange="configInput('introShadow',this.value);renderSeller()">${[['none','Sans'],['doux','Douce'],['marque','Marquée']].map(([v,l])=>`<option value="${v}" ${(c.introShadow||'doux')===v?'selected':''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label>Intensité ombre</label><input type="range" min="0" max="1" step="0.05" class="input" value="${esc(c.introShadowIntensity??.08)}" oninput="configInput('introShadowIntensity',this.value)"></div>
      <div class="field" style="grid-column:1/-1"><label>Couleur ombre</label><input type="color" class="input" value="${esc(c.introShadowColor||'#16263A')}" onchange="configInput('introShadowColor',this.value);renderSeller()"></div>
      <div class="field" style="grid-column:1/-1"><label>Image de fond</label><img class="img-preview" src="${safeImg(c.introBackgroundImage||INTRO_BG_DEFAULT)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt=""><input class="input" value="${esc(bannerInputValue(c.introBackgroundImage))}" placeholder="URL ou image importée" oninput="configInput('introBackgroundImage',this.value)"><label class="secondary-btn file-label" style="margin-top:6px">Importer<input type="file" accept="image/*" onchange="uploadIntroImage(this,'introBackgroundImage')"></label></div>
    </div></div>`;
}
function renderSellerConfig(box){
  const c = state.config, p = c.phones; const heroVal=c.heroImage&&c.heroImage.startsWith('data:')?'':c.heroImage;
  box.innerHTML = `<div class="seller-inner">
    <div class="seller-card"><h3>Identité de l’hôtel</h3><div class="seller-grid">
      ${cfgInput('cfgName','Nom de l’hôtel',c.hotelName,'hotelName','AZUR HÔTEL')}
      ${cfgInput('cfgSlogan','Slogan',c.slogan,'slogan','Hôtel · Bord de mer · Dakar')}
      ${cfgInput('cfgAddress','Adresse de l’hôtel',c.address||'','address','Boulevard de la Corniche, Dakar, Sénégal')}
      ${cfgInput('cfgMapQuery','Adresse carte (Google Maps)',c.mapQuery||'','mapQuery','Boulevard de la Corniche, Dakar, Sénégal')}
    </div>
    <div class="logo-type-buttons"><button class="secondary-btn ${c.logoType!=='image'?'active':''}" onclick="setLogoType('text')">Texte / Initiales</button><button class="secondary-btn ${c.logoType==='image'?'active':''}" onclick="setLogoType('image')">Image importée</button></div>
    <div class="logo-row"><div class="seller-logo" id="sellerLogoPreview">${c.logoType==='image'&&c.logoImage?`<img src="${safeImg(c.logoImage)}" alt="Logo">`:esc(c.logoText||'AH')}</div>
      <div class="logo-controls"><input class="input" maxlength="6" placeholder="Initiales (ex: AH)" value="${esc(c.logoText)}" oninput="configInput('logoText',this.value);document.getElementById('sellerLogoPreview').textContent=this.value||'AH'">
        <div style="display:flex;gap:6px;flex-wrap:wrap"><label class="secondary-btn file-label">Importer une image<input id="logoFile" type="file" accept="image/*" onchange="uploadLogo(this)"></label>${c.logoImage?`<button class="danger-btn" onclick="removeLogo()">Supprimer l’image</button>`:''}</div>
        <div class="help-text">L’image est compressée et synchronisée en ligne.</div></div></div>
    </div>
    ${introTextControlsHTML(c)}
    <div class="seller-card"><h3>Apparence / Couleurs</h3><div class="field-label">Couleur d’accentuation</div>
      <div class="color-presets">${[['Vert forêt','#1E4A3D'],['Bleu nuit','#16263A'],['Bordeaux','#7F1D1D'],['Sable','#9A7236'],['Gris ardoise','#4B5563'],['Noir encre','#1C1C1C']].map(([l,col])=>`<button class="secondary-btn color-preset ${(!state.config.accentColor&&col==='#1E4A3D')||state.config.accentColor===col?'active':''}" onclick="setAccentColor('${col}');renderSeller()"><span class="color-swatch" style="background:${col}"></span>${l}</button>`).join('')}</div>
      <div class="seller-grid" style="margin-top:12px"><div class="field"><label>Teinte</label><input id="accentColorPicker" type="color" class="input" value="${esc(state.config.accentColor||'#1E4A3D')}" onchange="setAccentColor(this.value);renderSeller()"></div><div class="field"><label>Code (hex)</label><input id="accentColorText" class="input" value="${esc(state.config.accentColor||'#1E4A3D')}" placeholder="#1E4A3D" onchange="setAccentColor(this.value);renderSeller()"></div></div>
      <div class="help-text">Appliquée aux boutons, badges, sélections et accents, synchronisée partout.</div>
    </div>
    <div class="seller-card"><h3>Bandeau défilant</h3><textarea class="input" rows="3" oninput="configInput('marqueeText',this.value)">${esc(c.marqueeText)}</textarea><div style="margin-top:8px"><button class="secondary-btn" onclick="rebuildMarquee()">Reconstruire depuis slogan + téléphone</button></div></div>
    <div class="seller-card"><h3>Numéros de contact</h3><div class="seller-grid">
      ${cfgInput('cfgRec','Téléphone (Appeler)',p.reception,'phones.reception','+221 ...')}
      ${cfgInput('cfgWa','WhatsApp (Nous contacter)',p.whatsapp,'phones.whatsapp','+221 ...')}
    </div><div class="help-text">Ces deux numéros alimentent le bouton « Appeler » et toutes les actions « Nous contacter ».</div></div>
    <div class="seller-card"><h3>Liens sociaux</h3><div class="seller-grid">
      ${cfgInput('cfgIg','Instagram',c.social.instagram,'social.instagram','https://www.instagram.com/...')}
      ${cfgInput('cfgFb','Facebook',c.social.facebook,'social.facebook','https://www.facebook.com/...')}
      ${cfgInput('cfgTw','Twitter',c.social.twitter,'social.twitter','https://twitter.com/...')}
    </div></div>
    <div class="seller-card"><h3>Bannière d’accueil (hero)</h3><div class="seller-grid">
      ${cfgInput('cfgHeroEyebrow','Surtitre',c.heroEyebrow,'heroEyebrow','Bienvenue à …')}
      ${cfgInput('cfgHeroTitle','Titre',c.heroTitle,'heroTitle','UN SÉJOUR…')}
      ${cfgInput('cfgHeroButton','Texte bouton principal',c.heroButton,'heroButton','Réserver un séjour')}
      ${cfgInput('cfgHeroButton2','Texte bouton secondaire',c.heroButton2||'','heroButton2','Découvrir les chambres')}
      <div class="field" style="grid-column:1/-1"><label>Sous-titre</label><input class="input" value="${esc(c.heroSubtitle)}" oninput="configInput('heroSubtitle',this.value)"></div>
    </div><div class="field-label">Photos du slider d’accueil (1 à 3)</div>
      <div class="banner-manager-list">
        <div class="gallery-edit-item"><div class="gallery-edit-thumb">${c.heroImage?`<img src="${safeImg(c.heroImage)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="">`:'Photo 1'}</div><div class="gallery-edit-main"><input class="input" value="${esc(heroVal)}" placeholder="${c.heroImage&&c.heroImage.startsWith('data:')?'[Image importée]':'URL de la photo'}" oninput="configInput('heroImage',this.value)"><div class="gallery-edit-actions"><label class="secondary-btn file-label">Importer<input type="file" accept="image/*" onchange="uploadHeroImage(this)"></label></div></div></div>
        <div class="gallery-edit-item"><div class="gallery-edit-thumb">${c.heroSlide2?`<img src="${safeImg(c.heroSlide2)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="">`:'Photo 2'}</div><div class="gallery-edit-main"><input class="input" value="${esc(bannerInputValue(c.heroSlide2))}" placeholder="URL de la photo (optionnelle)" oninput="configInput('heroSlide2',this.value)"><div class="gallery-edit-actions"><label class="secondary-btn file-label">Importer<input type="file" accept="image/*" onchange="uploadHeroSlide(this,2)"></label>${c.heroSlide2?`<button class="danger-btn" onclick="configInput('heroSlide2','');renderSeller()">Retirer</button>`:''}</div></div></div>
        <div class="gallery-edit-item"><div class="gallery-edit-thumb">${c.heroSlide3?`<img src="${safeImg(c.heroSlide3)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="">`:'Photo 3'}</div><div class="gallery-edit-main"><input class="input" value="${esc(bannerInputValue(c.heroSlide3))}" placeholder="URL de la photo (optionnelle)" oninput="configInput('heroSlide3',this.value)"><div class="gallery-edit-actions"><label class="secondary-btn file-label">Importer<input type="file" accept="image/*" onchange="uploadHeroSlide(this,3)"></label>${c.heroSlide3?`<button class="danger-btn" onclick="configInput('heroSlide3','');renderSeller()">Retirer</button>`:''}</div></div></div>
      </div>
    </div>
    <div class="seller-card"><h3>Présentation « À propos »</h3><div class="seller-grid">
      ${cfgInput('cfgAboutEye','Surtitre',c.about.eyebrow,'about.eyebrow','L’établissement')}
      ${cfgInput('cfgAboutTitle','Titre',c.about.title,'about.title','Un refuge élégant…')}
      <div class="field" style="grid-column:1/-1"><label>Texte</label><textarea class="input" rows="3" oninput="configInput('about.text',this.value)">${esc(c.about.text)}</textarea></div>
      <div class="field" style="grid-column:1/-1"><label>Statistiques (valeur | libellé, une par ligne)</label><textarea class="input" rows="3" oninput="setAboutStats(this.value)">${esc((c.about.stats||[]).map(s=>s.value+' | '+s.label).join('\n'))}</textarea></div>
    </div><div class="field-label">Photos du slider « À propos » (1 à 3)</div>${galleryItemsHTML({kind:'about'}, ['image','image2','image3'].map(k=>c.about[k]||''), 'about')}</div>
    <div class="seller-card"><h3>Bannière séparatrice</h3>
      <div class="seller-grid">
        ${cfgInput('cfgB2Title','Titre',c.bannerTwoTitle||'','bannerTwoTitle','')}
        ${cfgInput('cfgB2Text','Texte',c.bannerTwoText||'','bannerTwoText','')}
        ${cfgInput('cfgB2Button','Bouton',c.bannerTwoButton||'','bannerTwoButton','')}
        ${cfgInput('cfgB2Link','Lien bouton',c.bannerTwoLink||'','bannerTwoLink','https://...')}
        ${cfgInput('cfgEdSlogan','Grand slogan éditorial',c.editorialSlogan,'editorialSlogan','VOTRE HAVRE DE PAIX')}
      </div>
      <div class="field" style="margin-top:10px"><label>Photo 1</label><input class="input" value="${esc(bannerInputValue(c.bannerTwoImage))}" placeholder="URL ou image importée" oninput="configInput('bannerTwoImage',this.value)"><label class="secondary-btn file-label" style="margin-top:6px">Importer<input type="file" accept="image/*" onchange="uploadBannerTwoImage(this)"></label></div>
      <div class="field" style="margin-top:10px"><label>Photo 2 (optionnelle)</label><input class="input" value="${esc(bannerInputValue(c.bannerTwoImage2))}" placeholder="URL ou image importée" oninput="configInput('bannerTwoImage2',this.value)"><label class="secondary-btn file-label" style="margin-top:6px">Importer<input type="file" accept="image/*" onchange="uploadBannerTwoImage2(this)"></label>${c.bannerTwoImage2?`<button class="danger-btn" style="margin-left:8px" onclick="configInput('bannerTwoImage2','');renderSeller()">Retirer</button>`:''}</div>
    </div>
    ${carouselManagerHTML()}${pageBannerManagerHTML()}
    <div class="seller-card"><h3>Pied de page & mentions</h3><div class="seller-grid">
      ${cfgInput('cfgCopyright','Copyright',c.legal.copyright,'legal.copyright','© {year} {shop} — Tous droits réservés')}
      ${cfgInput('cfgCgvTitle','Titre CGV',c.legal.cgvTitle,'legal.cgvTitle','Conditions de réservation')}
      ${cfgInput('cfgPrivTitle','Titre Confidentialité',c.legal.privacyTitle,'legal.privacyTitle','Confidentialité')}
    </div><div class="field" style="margin-top:10px"><label>Texte CGV</label><textarea class="input" rows="4" oninput="configInput('legal.cgvText',this.value)">${esc(c.legal.cgvText)}</textarea></div><div class="field" style="margin-top:10px"><label>Texte confidentialité</label><textarea class="input" rows="4" oninput="configInput('legal.privacyText',this.value)">${esc(c.legal.privacyText)}</textarea></div></div>
  </div>`;
}
function setAboutStats(text){ const lines=(text||'').split('\n').map(l=>l.trim()).filter(Boolean); const stats=lines.map(l=>{ const [v, ...rest]=l.split('|'); return {value:(v||'').trim(), label:(rest.join('|')||'').trim()}; }); state.config.about.stats=stats; persist(true); renderAbout(); }
function setLogoType(type){ state.config.logoType=type; persist(true); renderHeader(); renderSeller(); }
async function uploadLogo(input){ const file=input.files&&input.files[0]; if(!file) return; const data=await compressImage(file,320,.82); if(!data) return toast('Image illisible'); state.config.logoImage=await uploadDataUrlToStorage(data,'config'); state.config.logoType='image'; persist(true); renderHeader(); renderSeller(); toast('Logo mis à jour'); }
function removeLogo(){ state.config.logoImage=''; state.config.logoType='text'; persist(true); renderHeader(); renderSeller(); }
function rebuildMarquee(){ const c=state.config; c.marqueeText=`${c.slogan}  ·  RÉSERVEZ VOTRE SÉJOUR  ·  ${c.phones.reception}`; persist(true); renderHeader(); renderSeller(); toast('Bandeau reconstruit'); }
async function uploadHeroImage(input){ const file=input.files&&input.files[0]; if(!file) return; const data=await compressImage(file,1200,.72); if(!data) return toast('Image illisible'); state.config.heroImage=await uploadDataUrlToStorage(data,'config'); persist(true); renderHeader(); renderSeller(); toast('Bannière mise à jour'); }
async function uploadHeroSlide(input, n){ const file=input.files&&input.files[0]; if(!file) return; const data=await compressImage(file,1200,.72); if(!data) return toast('Image illisible'); const key = n===2?'heroSlide2':'heroSlide3'; state.config[key]=await uploadDataUrlToStorage(data,'config'); persist(true); renderHeader(); renderSeller(); toast('Photo mise à jour'); }
async function uploadIntroImage(input,key){ const file=input.files&&input.files[0]; if(!file) return; const data=await compressImage(file,1000,.8); if(!data) return toast('Image illisible'); state.config[key]=await uploadDataUrlToStorage(data,'config'); persist(true); updateIntroContent(); renderSeller(); toast('Image mise à jour'); }
async function uploadBannerTwoImage(input){ const file=input.files&&input.files[0]; if(!file) return; const data=await compressImage(file,1200,.72); if(!data) return toast('Image illisible'); state.config.bannerTwoImage=await uploadDataUrlToStorage(data,'config'); persist(true); renderBannerTwo(); renderSeller(); toast('Bannière 2 mise à jour'); }
async function uploadBannerTwoImage2(input){ const file=input.files&&input.files[0]; if(!file) return; const data=await compressImage(file,1200,.72); if(!data) return toast('Image illisible'); state.config.bannerTwoImage2=await uploadDataUrlToStorage(data,'config'); persist(true); renderBannerTwo(); renderSeller(); toast('Photo 2 mise à jour'); }

/* ---- catégories ---- */
function renderSellerCats(box){
  box.innerHTML = `<div class="seller-inner"><div class="seller-card"><h3>Ajouter une catégorie de chambre</h3><div class="seller-grid seller-grid-3">
    <input id="newCatName" class="input" placeholder="Nom (ex: Villas)"><input id="newCatShort" class="input" placeholder="Raccourci (ex: Villas)"><button class="primary-btn" onclick="addCategory()">Ajouter</button></div></div>
    <div class="seller-card"><h3>Catégories (${state.categories.length})</h3>${state.categories.map(cat=>`<div style="display:flex;gap:8px;flex-wrap:wrap;padding:10px 0;border-bottom:1px solid #F1F3F5"><input class="input" style="flex:1;min-width:150px" value="${esc(cat.name)}" placeholder="Nom" onchange="updateCat('${esc(cat.id)}','name',this.value)"><input class="input" style="width:130px" value="${esc(cat.short)}" placeholder="Raccourci" onchange="updateCat('${esc(cat.id)}','short',this.value)"><button class="danger-btn" onclick="deleteCat('${esc(cat.id)}')">Supprimer</button></div>`).join('')||'<p class="summary-note">Aucune catégorie.</p>'}</div></div>`;
}
function addCategory(){ const name=document.getElementById('newCatName').value.trim(); const short=document.getElementById('newCatShort').value.trim(); if(!name) return toast('Indiquez un nom'); state.categories.push({id:uid(),name,short:short||name}); save(true); renderSeller(); toast('Catégorie ajoutée'); }
function updateCat(id,k,val){ const c=state.categories.find(x=>x.id===id); if(!c) return; c[k]=val.trim()||c.name; persist(true); renderClient(); }
function deleteCat(id){ if(state.categories.length<=1) return toast('Gardez au moins une catégorie'); const c=state.categories.find(x=>x.id===id); if(!confirm(`Supprimer « ${c?c.name:''} » ? Les chambres seront déplacées.`)) return; const fb=state.categories.find(x=>x.id!==id); state.rooms.forEach(r=>{ if(r.categoryId===id) r.categoryId=fb.id; }); state.categories=state.categories.filter(x=>x.id!==id); if(activeCat===id) activeCat='all'; save(true); renderSeller(); toast('Catégorie supprimée'); }

/* ---- chambres ---- */
function renderSellerRooms(box){
  if(editingRoomId!==null){ renderRoomEditor(box); return; }
  box.innerHTML = `<div class="seller-inner"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Chambres & Suites (${state.rooms.length})</h3><button class="primary-btn" onclick="startNewRoom()">Nouvelle chambre</button></div>
    ${state.rooms.map(r=>{ const cat=state.categories.find(c=>c.id===r.categoryId); const img=(r.images||[])[0]||FALLBACK_IMG; return `<div class="seller-room"><img src="${safeImg(img)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt=""><div class="seller-room-info"><div class="seller-room-name">${esc(r.name)}</div><div class="seller-room-meta">${fmt(r.price)} / nuit · ${esc(cat?.short||'—')} · ${(r.images||[]).filter(Boolean).length} photo(s)</div></div><div class="seller-room-actions"><button class="secondary-btn" onclick="editRoom('${esc(r.id)}')">Modifier</button><button class="danger-btn" onclick="deleteRoom('${esc(r.id)}')">Supprimer</button></div></div>`; }).join('')||'<div class="empty-state"><h3>Aucune chambre</h3><p>Cliquez sur « Nouvelle chambre ».</p></div>'}</div>`;
}
function startNewRoom(){ editingRoomId='__new__'; roomDraft={id:uid(),name:'',price:'',oldPrice:'',categoryId:state.categories[0]?.id||'',capacity:'',size:'',beds:'',view:'',badge:'',description:'',images:['','',''],amenities:[]}; renderSeller(); }
function editRoom(id){ const r=state.rooms.find(x=>x.id===id); if(!r) return; editingRoomId=id; roomDraft=clone(r); roomDraft.images=[...(r.images||[]),'','',''].slice(0,3); renderSeller(); }
function cancelRoom(){ editingRoomId=null; roomDraft=null; renderSeller(); }
function deleteRoom(id){ if(!confirm('Supprimer cette chambre ?')) return; state.rooms=state.rooms.filter(r=>r.id!==id); state.favorites=state.favorites.filter(f=>f!==id); state.reservation=state.reservation.filter(i=>i.roomId!==id); save(true); renderSeller(); toast('Chambre supprimée'); }
function renderRoomEditor(box){
  const d=roomDraft;
  box.innerHTML = `<div class="seller-inner"><div class="seller-card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:14px"><h3 style="margin:0">${editingRoomId==='__new__'?'Nouvelle chambre':'Modifier la chambre'}</h3><button class="secondary-btn" onclick="cancelRoom()">Retour</button></div>
    <div class="seller-grid">
      <div class="field" style="grid-column:1/-1"><label>Nom de la chambre *</label><input id="rName" class="input" value="${esc(d.name)}" placeholder="Ex: Suite Azur Océan"></div>
      <div class="field"><label>Prix / nuit (FCFA) *</label><input id="rPrice" type="number" min="0" class="input" value="${esc(d.price)}" placeholder="45000"></div>
      <div class="field"><label>Ancien prix (facultatif)</label><input id="rOld" type="number" min="0" class="input" value="${esc(d.oldPrice)}" placeholder=""></div>
      <div class="field"><label>Catégorie</label><select id="rCat" class="input">${state.categories.map(c=>`<option value="${esc(c.id)}" ${c.id===d.categoryId?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div>
      <div class="field"><label>Badge</label><select id="rBadge" class="input">${['','Populaire','Signature','Famille','Coup de cœur','Nouveau'].map(b=>`<option value="${b}" ${d.badge===b?'selected':''}>${b||'Aucun'}</option>`).join('')}</select></div>
      <div class="field"><label>Capacité</label><input id="rCap" class="input" value="${esc(d.capacity)}" placeholder="2 personnes"></div>
      <div class="field"><label>Superficie</label><input id="rSize" class="input" value="${esc(d.size)}" placeholder="26 m²"></div>
      <div class="field"><label>Lits</label><input id="rBeds" class="input" value="${esc(d.beds)}" placeholder="1 grand lit"></div>
      <div class="field"><label>Vue</label><input id="rView" class="input" value="${esc(d.view)}" placeholder="Vue mer"></div>
      <div class="field" style="grid-column:1/-1"><label>Équipements (séparés par des virgules)</label><input id="rAmen" class="input" value="${esc((d.amenities||[]).join(', '))}" placeholder="Wi-Fi, Climatisation, Petit-déjeuner"></div>
      <div class="field" style="grid-column:1/-1"><label>Description</label><textarea id="rDesc" class="input" rows="3" placeholder="Description de la chambre…">${esc(d.description)}</textarea></div>
    </div>
    <div style="border-top:1px solid var(--line);margin-top:16px;padding-top:14px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><span class="field-label">Photos (2 à 3)</span><span class="help-text" style="margin:0">URL ou import</span></div><div class="room-edit-photos">${[0,1,2].map(i=>photoSlotHTML(i,d.images[i]||'')).join('')}</div></div>
    <div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap"><button class="primary-btn" style="flex:1" onclick="saveRoom()">Enregistrer</button><button class="secondary-btn" onclick="cancelRoom()">Annuler</button></div>
  </div></div>`;
}
function photoSlotHTML(i,val){ const isData=val&&val.startsWith('data:'); return `<div class="photo-slot"><div class="photo-preview">${val?`<img src="${safeImg(val)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="Photo ${i+1}">`:`Photo ${i+1}`}</div><input class="input" value="${esc(isData?'':val)}" placeholder="${isData?'[Image importée]':'URL de la photo'}" oninput="setDraftPhoto(${i},this.value)"><label class="secondary-btn file-label">Importer<input type="file" accept="image/*" onchange="uploadRoomPhoto(this,${i})"></label>${val?`<button class="danger-btn" style="width:100%;margin-top:6px" onclick="setDraftPhoto(${i},'');renderSeller()">Retirer</button>`:''}</div>`; }
function setDraftPhoto(i,val){ if(!roomDraft.images) roomDraft.images=['','','']; roomDraft.images[i]=val.trim(); }
async function uploadRoomPhoto(input,i){ const file=input.files&&input.files[0]; if(!file) return; toast('Compression & envoi…'); const data=await compressImage(file,760,.72); if(!data) return toast('Image illisible'); const up=await uploadDataUrlToStorage(data,'rooms'); roomDraft.images[i]=up; renderSeller(); toast(up!==data?`Photo ${i+1} envoyée sur le cloud`:`Photo ${i+1} importée`); }
function saveRoom(){ const d=roomDraft; const name=document.getElementById('rName').value.trim(); const priceRaw=document.getElementById('rPrice').value; if(!name) return toast('Le nom est obligatoire'); if(priceRaw==='') return toast('Le prix est obligatoire'); const price=Number(priceRaw); if(isNaN(price)||price<0) return toast('Prix invalide'); const images=(d.images||[]).filter(Boolean).slice(0,3); if(images.length<2) return toast('Ajoutez au moins 2 photos'); const obj={id:d.id,name,price,oldPrice:Number(document.getElementById('rOld').value)||0,categoryId:document.getElementById('rCat').value,badge:document.getElementById('rBadge').value,capacity:document.getElementById('rCap').value.trim(),size:document.getElementById('rSize').value.trim(),beds:document.getElementById('rBeds').value.trim(),view:document.getElementById('rView').value.trim(),amenities:document.getElementById('rAmen').value.split(',').map(s=>s.trim()).filter(Boolean),description:document.getElementById('rDesc').value.trim(),images}; const idx=state.rooms.findIndex(r=>r.id===d.id); if(idx>=0) state.rooms[idx]=obj; else state.rooms.push(obj); editingRoomId=null; roomDraft=null; save(true); renderSeller(); toast('Chambre enregistrée et synchronisée'); }

/* ---- carte & menu ---- */
function renderSellerMenu(box){
  if(editingMenuId!==null){ renderMenuEditor(box); return; }
  const m = state.menu || {}; const secs = menuSections();
  box.innerHTML = `<div class="seller-inner">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Carte & Menu (${secs.length} section(s))</h3><button class="primary-btn" onclick="startNewMenuSec()">Nouvelle section</button></div>
    <div class="seller-card"><h3>Textes de la page carte</h3>
      <div class="field"><label>Introduction</label><textarea class="input" rows="2" oninput="menuInput('intro',this.value)">${esc(m.intro||'')}</textarea></div>
      <div class="field" style="margin-top:10px"><label>Horaires (affichés sur la page et l’accueil)</label><input class="input" value="${esc(m.hours||'')}" placeholder="Restaurant · 12h–23h — Bar · 10h–00h" oninput="menuInput('hours',this.value)"></div>
      <div class="field" style="margin-top:10px"><label>Note pratique</label><textarea class="input" rows="2" oninput="menuInput('note',this.value)">${esc(m.note||'')}</textarea></div>
      <div class="field-label">Photos du slider de la carte (1 à 6)</div>
      ${galleryItemsHTML({kind:'menu'}, m.images||[], 'menu')}
    </div>
    <div class="seller-card"><h3>Sections de la carte</h3>
      ${secs.map((sec,si)=>`<div class="banner-manager-item"><div class="banner-manager-head"><strong>${esc(sec.name||'Section '+(si+1))}</strong><div class="banner-manager-actions"><button class="secondary-btn" onclick="moveMenuSec('${esc(sec.id)}',-1)">Monter</button><button class="secondary-btn" onclick="moveMenuSec('${esc(sec.id)}',1)">Descendre</button><button class="secondary-btn" onclick="editMenuSec('${esc(sec.id)}')">Modifier</button><button class="danger-btn" onclick="deleteMenuSec('${esc(sec.id)}')">Supprimer</button></div></div>
        <div class="seller-room-meta">${esc(sec.tagline||'')} · ${(sec.items||[]).length} article(s)${(sec.photos&&sec.photos.length)?` · ${sec.photos.length} photo(s)`:''}</div>
        ${(sec.items||[]).map(it=>`<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--line-soft);font-size:12px"><span>${esc(it.name)}</span><b style="white-space:nowrap">${fmt(it.price)}</b></div>`).join('')}
      </div>`).join('')||'<p class="summary-note">Aucune section. Cliquez sur « Nouvelle section ».</p>'}
    </div></div>`;
}
function startNewMenuSec(){ editingMenuId='__new__'; menuDraft={id:uid(),name:'',tagline:'',photos:[''],items:[{id:uid(),name:'',description:'',price:'',tag:''}]}; renderSeller(); }
function editMenuSec(id){ const s = menuSections().find(x=>x.id===id); if(!s) return; editingMenuId=id; menuDraft=clone(s); menuDraft.photos = (s.photos&&s.photos.length)?[...s.photos]:['']; menuDraft.items = (s.items||[]).map(it=>({...it,price:String(it.price??'')})); if(!menuDraft.items.length) menuDraft.items=[{id:uid(),name:'',description:'',price:'',tag:''}]; renderSeller(); }
function cancelMenuSec(){ editingMenuId=null; menuDraft=null; renderSeller(); }
function deleteMenuSec(id){ const s = menuSections().find(x=>x.id===id); if(!confirm(`Supprimer la section « ${s?s.name:''} » et ses articles ?`)) return; state.menu.sections = menuSections().filter(x=>x.id!==id); persist(true); renderMenu(); renderMenuTeaser(); renderSeller(); toast('Section supprimée'); }
function moveMenuSec(id,dir){ const secs = menuSections(); const i = secs.findIndex(x=>x.id===id), t = i+dir; if(i<0||t<0||t>=secs.length) return; [secs[i],secs[t]]=[secs[t],secs[i]]; state.menu.sections = secs; persist(true); renderMenu(); renderMenuTeaser(); renderSeller(); }
function draftItemInput(i,k,v){ if(!menuDraft || !menuDraft.items[i]) return; menuDraft.items[i][k]=v; }
function addDraftItem(){ if(!menuDraft) return; menuDraft.items.push({id:uid(),name:'',description:'',price:'',tag:''}); renderSeller(); }
function removeDraftItem(i){ if(!menuDraft) return; menuDraft.items.splice(i,1); if(!menuDraft.items.length) menuDraft.items=[{id:uid(),name:'',description:'',price:'',tag:''}]; renderSeller(); }
function renderMenuEditor(box){
  const d = menuDraft;
  box.innerHTML = `<div class="seller-inner"><div class="seller-card">
    <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:14px"><h3 style="margin:0">${editingMenuId==='__new__'?'Nouvelle section':'Modifier la section'}</h3><button class="secondary-btn" onclick="cancelMenuSec()">Retour</button></div>
    <div class="seller-grid">
      <div class="field"><label>Nom de la section *</label><input id="msName" class="input" value="${esc(d.name)}" placeholder="Ex: Entrées" oninput="menuDraft.name=this.value"></div>
      <div class="field"><label>Sous-titre / horaire (facultatif)</label><input id="msTag" class="input" value="${esc(d.tagline||'')}" placeholder="Ex: Servi de 12h à 23h" oninput="menuDraft.tagline=this.value"></div>
    </div>
    <div class="field-label">Articles de la section</div>
    ${d.items.map((it,i)=>`<div class="banner-manager-item"><div class="banner-manager-head"><strong>Article ${i+1}</strong><div class="banner-manager-actions"><button class="danger-btn" onclick="removeDraftItem(${i})">Supprimer</button></div></div>
      <div class="seller-grid">
        <div class="field" style="grid-column:1/-1"><label>Nom du plat / boisson</label><input class="input" id="mi-name-${i}" value="${esc(it.name)}" placeholder="Ex: Thiof grillé, sauce latta" oninput="draftItemInput(${i},'name',this.value)"></div>
        <div class="field" style="grid-column:1/-1"><label>Description (facultatif)</label><input class="input" value="${esc(it.description||'')}" placeholder="Ingrédients, accompagnement…" oninput="draftItemInput(${i},'description',this.value)"></div>
        <div class="field"><label>Prix (FCFA)</label><input class="input" type="number" min="0" value="${esc(it.price)}" placeholder="8500" oninput="draftItemInput(${i},'price',this.value)"></div>
        <div class="field"><label>Étiquette (facultatif)</label><input class="input" value="${esc(it.tag||'')}" placeholder="Signature, Populaire…" oninput="draftItemInput(${i},'tag',this.value)"></div>
      </div></div>`).join('')}
    <button class="secondary-btn" onclick="addDraftItem()">Ajouter un article</button>
    <div style="border-top:1px solid var(--line);margin-top:16px;padding-top:14px"><div class="field-label" style="margin-top:0">Photos de la section (facultatif, 1 à 6)</div>${galleryItemsHTML({kind:'menuSec', id:d.id}, d.photos||[], 'menu')}</div>
    <div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap"><button class="primary-btn" style="flex:1" onclick="saveMenuSec()">Enregistrer la section</button><button class="secondary-btn" onclick="cancelMenuSec()">Annuler</button></div>
  </div></div>`;
}
function saveMenuSec(){
  const d = menuDraft; if(!d) return;
  const name = (document.getElementById('msName')?.value || d.name || '').trim();
  if(!name) return toast('Le nom de la section est obligatoire');
  const items = (d.items||[]).map(it => ({ id: it.id||uid(), name: String(it.name||'').trim(), description: String(it.description||'').trim(), price: Number(String(it.price).replace(',','.'))||0, tag: String(it.tag||'').trim() })).filter(it => it.name);
  if(!items.length) return toast('Ajoutez au moins un article avec un nom');
  const obj = { id: d.id, name, tagline: String(d.tagline||'').trim(), items, photos: (d.photos||[]).filter(Boolean).slice(0,6) };
  if(!state.menu) state.menu = clone(DEFAULT_STATE.menu);
  const secs = menuSections(); const idx = secs.findIndex(x=>x.id===obj.id); if(idx>=0) secs[idx]=obj; else secs.push(obj); state.menu.sections = secs;
  editingMenuId = null; menuDraft = null; persist(true); renderMenu(); renderMenuTeaser(); renderSeller(); toast('Section enregistrée et synchronisée');
}

/* ---- offres ---- */
function renderSellerOffers(box){
  if(editingOfferId!==null){ renderOfferEditor(box); return; }
  box.innerHTML = `<div class="seller-inner"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Offres (${state.offers.length})</h3><button class="primary-btn" onclick="startNewOffer()">Nouvelle offre</button></div>${state.offers.map(o=>`<div class="seller-room"><img src="${safeImg(o.image)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt=""><div class="seller-room-info"><div class="seller-room-name">${esc(o.title)}</div><div class="seller-room-meta">${esc(o.badge||'')} · ${esc(o.valid||'')}</div></div><div class="seller-room-actions"><button class="secondary-btn" onclick="editOffer('${esc(o.id)}')">Modifier</button><button class="danger-btn" onclick="deleteOffer('${esc(o.id)}')">Supprimer</button></div></div>`).join('')||'<div class="empty-state"><h3>Aucune offre</h3></div>'}</div>`;
}
function startNewOffer(){ editingOfferId='__new__'; offerDraft={id:uid(),title:'',description:'',image:'',badge:'',valid:'',link:'rooms'}; renderSeller(); }
function editOffer(id){ const o=state.offers.find(x=>x.id===id); if(!o) return; editingOfferId=id; offerDraft=clone(o); renderSeller(); }
function cancelOffer(){ editingOfferId=null; offerDraft=null; renderSeller(); }
function deleteOffer(id){ if(!confirm('Supprimer cette offre ?')) return; state.offers=state.offers.filter(o=>o.id!==id); save(true); renderSeller(); toast('Offre supprimée'); }
function renderOfferEditor(box){ const d=offerDraft; box.innerHTML=`<div class="seller-inner"><div class="seller-card"><div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:14px"><h3 style="margin:0">${editingOfferId==='__new__'?'Nouvelle offre':'Modifier l’offre'}</h3><button class="secondary-btn" onclick="cancelOffer()">Retour</button></div><div class="seller-grid"><div class="field"><label>Titre *</label><input id="oT" class="input" value="${esc(d.title)}" placeholder="Escape 3 nuits"></div><div class="field"><label>Badge</label><input id="oB" class="input" value="${esc(d.badge)}" placeholder="-15 %"></div><div class="field" style="grid-column:1/-1"><label>Description</label><textarea id="oD" class="input" rows="3">${esc(d.description)}</textarea></div><div class="field"><label>Validité</label><input id="oV" class="input" value="${esc(d.valid)}" placeholder="Valable toute l’année"></div><div class="field"><label>Lien (vue : rooms, menu, location… ou URL)</label><input id="oL" class="input" value="${esc(d.link||'')}" placeholder="rooms"></div><div class="field" style="grid-column:1/-1"><label>Image</label>${d.image?`<img class="hero-preview" src="${safeImg(d.image)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="">`:''}<input class="input" value="${esc(bannerInputValue(d.image))}" placeholder="URL ou import" oninput="offerDraft.image=this.value"><label class="secondary-btn file-label" style="margin-top:6px">Importer<input type="file" accept="image/*" onchange="uploadOfferImage(this)"></label></div></div><div style="display:flex;gap:8px;margin-top:18px"><button class="primary-btn" style="flex:1" onclick="saveOffer()">Enregistrer</button><button class="secondary-btn" onclick="cancelOffer()">Annuler</button></div></div></div>`; }
async function uploadOfferImage(input){ const file=input.files&&input.files[0]; if(!file) return; const data=await compressImage(file,900,.72); if(!data) return toast('Image illisible'); offerDraft.image=await uploadDataUrlToStorage(data,'misc'); renderSeller(); toast('Image mise à jour'); }
function saveOffer(){ const d=offerDraft; const title=document.getElementById('oT').value.trim(); if(!title) return toast('Le titre est obligatoire'); const obj={id:d.id,title,description:document.getElementById('oD').value.trim(),badge:document.getElementById('oB').value.trim(),valid:document.getElementById('oV').value.trim(),link:document.getElementById('oL').value.trim(),image:d.image||''}; const idx=state.offers.findIndex(o=>o.id===d.id); if(idx>=0) state.offers[idx]=obj; else state.offers.push(obj); editingOfferId=null; offerDraft=null; save(true); renderSeller(); toast('Offre enregistrée'); }

/* ---- services ---- */
const SERVICE_ICON_CHOICES = ['utensils','cocktail','coffee','spa','waves','bell','music','party','dumbbell','shuttle','car','bed','sparkle','hotel','info'];
function renderSellerServices(box){
  if(editingServiceId!==null){ renderServiceEditor(box); return; }
  box.innerHTML = `<div class="seller-inner"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Services (${state.services.length})</h3><button class="primary-btn" onclick="startNewService()">Nouveau service</button></div>${state.services.map(s=>`<div class="seller-room"><img src="${safeImg(s.image)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt=""><div class="seller-room-info"><div class="seller-room-name">${esc(s.name)}</div><div class="seller-room-meta">${esc(s.description||'').slice(0,70)}</div></div><div class="seller-room-actions"><button class="secondary-btn" onclick="editService('${esc(s.id)}')">Modifier</button><button class="danger-btn" onclick="deleteService('${esc(s.id)}')">Supprimer</button></div></div>`).join('')||'<div class="empty-state"><h3>Aucun service</h3></div>'}</div>`;
}
function startNewService(){ editingServiceId='__new__'; serviceDraft={id:uid(),name:'',description:'',icon:'sparkle',image:''}; renderSeller(); }
function editService(id){ const s=state.services.find(x=>x.id===id); if(!s) return; editingServiceId=id; serviceDraft=clone(s); renderSeller(); }
function cancelService(){ editingServiceId=null; serviceDraft=null; renderSeller(); }
function deleteService(id){ if(!confirm('Supprimer ce service ?')) return; state.services=state.services.filter(s=>s.id!==id); save(true); renderSeller(); toast('Service supprimé'); }
function renderServiceEditor(box){ const d=serviceDraft; box.innerHTML=`<div class="seller-inner"><div class="seller-card"><div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:14px"><h3 style="margin:0">${editingServiceId==='__new__'?'Nouveau service':'Modifier le service'}</h3><button class="secondary-btn" onclick="cancelService()">Retour</button></div><div class="seller-grid"><div class="field"><label>Nom *</label><input id="sN" class="input" value="${esc(d.name)}" placeholder="Spa & bien-être"></div><div class="field"><label>Icône</label><select id="sI" class="input">${SERVICE_ICON_CHOICES.map(k=>`<option value="${k}" ${d.icon===k?'selected':''}>${k}</option>`).join('')}</select></div><div class="field" style="grid-column:1/-1"><label>Description</label><textarea id="sD" class="input" rows="3">${esc(d.description)}</textarea></div><div class="field" style="grid-column:1/-1"><label>Image</label>${d.image?`<img class="hero-preview" src="${safeImg(d.image)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="">`:''}<input class="input" value="${esc(bannerInputValue(d.image))}" placeholder="URL ou import" oninput="serviceDraft.image=this.value"><label class="secondary-btn file-label" style="margin-top:6px">Importer<input type="file" accept="image/*" onchange="uploadServiceImage(this)"></label></div></div><div style="display:flex;gap:8px;margin-top:18px"><button class="primary-btn" style="flex:1" onclick="saveService()">Enregistrer</button><button class="secondary-btn" onclick="cancelService()">Annuler</button></div></div></div>`; }
async function uploadServiceImage(input){ const file=input.files&&input.files[0]; if(!file) return; const data=await compressImage(file,800,.72); if(!data) return toast('Image illisible'); serviceDraft.image=await uploadDataUrlToStorage(data,'misc'); renderSeller(); toast('Image mise à jour'); }
function saveService(){ const d=serviceDraft; const name=document.getElementById('sN').value.trim(); if(!name) return toast('Le nom est obligatoire'); const obj={id:d.id,name,icon:document.getElementById('sI').value||'sparkle',description:document.getElementById('sD').value.trim(),image:d.image||''}; const idx=state.services.findIndex(s=>s.id===d.id); if(idx>=0) state.services[idx]=obj; else state.services.push(obj); editingServiceId=null; serviceDraft=null; save(true); renderSeller(); toast('Service enregistré'); }

/* ---- actualités ---- */
function renderSellerNews(box){
  if(editingNewsId!==null){ renderNewsEditor(box); return; }
  box.innerHTML = `<div class="seller-inner"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Actualités (${state.news.length})</h3><button class="primary-btn" onclick="startNewNews()">Nouvelle actualité</button></div>${state.news.map(n=>`<div class="seller-room"><img src="${safeImg(n.image)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt=""><div class="seller-room-info"><div class="seller-room-name">${esc(n.title)}</div><div class="seller-room-meta">${esc(n.date||'')}${(n.gallery&&n.gallery.length>1)?` · ${n.gallery.length} photos`:''}</div></div><div class="seller-room-actions"><button class="secondary-btn" onclick="editNews('${esc(n.id)}')">Modifier</button><button class="danger-btn" onclick="deleteNews('${esc(n.id)}')">Supprimer</button></div></div>`).join('')||'<div class="empty-state"><h3>Aucune actualité</h3></div>'}</div>`;
}
function startNewNews(){ editingNewsId='__new__'; newsDraft={id:uid(),title:'',date:new Date().toLocaleDateString('fr-FR'),excerpt:'',body:'',image:'',gallery:[]}; renderSeller(); }
function editNews(id){ const n=state.news.find(x=>x.id===id); if(!n) return; editingNewsId=id; newsDraft=clone(n); newsDraft.gallery = Array.isArray(n.gallery)?[...n.gallery]:[]; renderSeller(); }
function cancelNews(){ editingNewsId=null; newsDraft=null; renderSeller(); }
function deleteNews(id){ if(!confirm('Supprimer cette actualité ?')) return; state.news=state.news.filter(n=>n.id!==id); save(true); renderSeller(); toast('Actualité supprimée'); }
function renderNewsEditor(box){
  const d=newsDraft;
  box.innerHTML=`<div class="seller-inner"><div class="seller-card"><div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:14px"><h3 style="margin:0">${editingNewsId==='__new__'?'Nouvelle actualité':'Modifier l’actualité'}</h3><button class="secondary-btn" onclick="cancelNews()">Retour</button></div>
  <div class="seller-grid"><div class="field"><label>Titre *</label><input id="nT" class="input" value="${esc(d.title)}" placeholder="Festival de l’été"></div><div class="field"><label>Date</label><input id="nD" class="input" value="${esc(d.date)}" placeholder="12 juin 2026"></div><div class="field" style="grid-column:1/-1"><label>Accroche (extrait)</label><input id="nE" class="input" value="${esc(d.excerpt)}" placeholder="Résumé en une ligne"></div><div class="field" style="grid-column:1/-1"><label>Texte complet</label><textarea id="nB" class="input" rows="5">${esc(d.body)}</textarea></div><div class="field" style="grid-column:1/-1"><label>Image principale</label>${d.image?`<img class="hero-preview" src="${safeImg(d.image)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="">`:''}<input class="input" value="${esc(bannerInputValue(d.image))}" placeholder="URL ou import" oninput="newsDraft.image=this.value"><label class="secondary-btn file-label" style="margin-top:6px">Importer<input type="file" accept="image/*" onchange="uploadNewsImage(this)"></label></div></div>
  <div style="border-top:1px solid var(--line);margin-top:16px;padding-top:14px"><div class="field-label" style="margin-top:0">Galerie de l’article — photos du slider (facultatif)</div>${galleryItemsHTML({kind:'news', id:d.id}, d.gallery||[], 'news')}</div>
  <div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap"><button class="primary-btn" style="flex:1" onclick="saveNews()">Enregistrer</button><button class="secondary-btn" onclick="cancelNews()">Annuler</button></div></div></div>`;
}
async function uploadNewsImage(input){ const file=input.files&&input.files[0]; if(!file) return; const data=await compressImage(file,900,.72); if(!data) return toast('Image illisible'); newsDraft.image=await uploadDataUrlToStorage(data,'misc'); renderSeller(); toast('Image mise à jour'); }
function saveNews(){ const d=newsDraft; const title=document.getElementById('nT').value.trim(); if(!title) return toast('Le titre est obligatoire'); const obj={id:d.id,title,date:document.getElementById('nD').value.trim()||new Date().toLocaleDateString('fr-FR'),excerpt:document.getElementById('nE').value.trim(),body:document.getElementById('nB').value.trim(),image:d.image||'',gallery:(d.gallery||[]).filter(Boolean)}; const idx=state.news.findIndex(n=>n.id===d.id); if(idx>=0) state.news[idx]=obj; else state.news.push(obj); editingNewsId=null; newsDraft=null; save(true); renderSeller(); toast('Actualité enregistrée'); }

/* ---- localisation ---- */
function renderSellerLocation(box){
  const l = state.location || {}; const c = state.config;
  box.innerHTML = `<div class="seller-inner"><div class="seller-card"><h3>Section « Localisation »</h3>
    <div class="seller-grid">
      <div class="field"><label>Surtitre</label><input class="input" value="${esc(l.label||'')}" placeholder="Nous trouver" oninput="locInput('label',this.value)"></div>
      <div class="field"><label>Titre</label><input class="input" value="${esc(l.title||'')}" placeholder="Face à l’Atlantique…" oninput="locInput('title',this.value)"></div>
      <div class="field" style="grid-column:1/-1"><label>Texte de présentation</label><textarea class="input" rows="3" oninput="locInput('text',this.value)">${esc(l.text||'')}</textarea></div>
      <div class="field" style="grid-column:1/-1"><label>Adresse affichée</label><input class="input" value="${esc(l.address||'')}" placeholder="Boulevard de la Corniche, Dakar" oninput="locInput('address',this.value)"></div>
      <div class="field"><label>Horaires</label><input class="input" value="${esc(l.hours||'')}" placeholder="Réception 24 h/24" oninput="locInput('hours',this.value)"></div>
      <div class="field"><label>Accès / transport</label><input class="input" value="${esc(l.transport||'')}" placeholder="25 min de l’aéroport…" oninput="locInput('transport',this.value)"></div>
      <div class="field" style="grid-column:1/-1"><label>Adresse de recherche Google Maps (utilisée pour le bouton Itinéraire)</label><input class="input" value="${esc(l.mapQuery ?? c.mapQuery ?? '')}" placeholder="Boulevard de la Corniche, Dakar, Sénégal" oninput="locInput('mapQuery',this.value)"></div>
      <div class="field" style="grid-column:1/-1"><label>Lien d’itinéraire personnalisé (facultatif — remplace la recherche Google Maps)</label><input class="input" value="${esc(l.mapLink||'')}" placeholder="https://maps.google.com/…" oninput="locInput('mapLink',this.value)"></div>
      <div class="field" style="grid-column:1/-1"><label>Photo d’illustration</label>${l.image?`<img class="hero-preview" src="${safeImg(l.image)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" alt="">`:''}<input class="input" value="${esc(bannerInputValue(l.image))}" placeholder="URL ou import" oninput="locInput('image',this.value)"><label class="secondary-btn file-label" style="margin-top:6px">Importer<input type="file" accept="image/*" onchange="uploadLocImage(this)"></label></div>
    </div>
    <div class="help-text">Le bouton « Itinéraire » ouvre Google Maps dans un nouvel onglet avec l’adresse ci-dessus (ou votre lien personnalisé).</div>
    <div class="notice" style="margin-top:12px"><b>Aperçu du bouton :</b> <a class="text-link" href="${esc(gmapHref())}" target="_blank" rel="noopener noreferrer">Ouvrir l’itinéraire</a></div>
  </div></div>`;
}
async function uploadLocImage(input){ const file=input.files&&input.files[0]; if(!file) return; const data=await compressImage(file,1100,.72); if(!data) return toast('Image illisible'); state.location.image=await uploadDataUrlToStorage(data,'config'); persist(true); renderLocTeaser(); renderLocation(); renderInfo(); renderSeller(); toast('Image mise à jour'); }

/* ---- données & sécurité ---- */
function renderSellerData(box){
  const size=(JSON.stringify(state).length/1024).toFixed(1); const defaultCreds=isDefaultCredentials(); const b64=countBase64Images();
  box.innerHTML = `<div class="seller-inner">
    ${b64>0?`<div class="seller-card"><h3>Optimiser la vitesse</h3><p class="summary-note"><b>${b64} image(s)</b> encore en base64 (${size} Ko). Migrez-les vers Supabase Storage pour un chargement quasi instantané.</p><button class="primary-btn" onclick="migrateImagesToStorage()">Migrer ${b64} image(s)</button></div>`:''}
    <div class="seller-card"><h3>Sécurité</h3>${defaultCreds?`<div class="notice notice-warning"><b>Mot de passe par défaut actif.</b> Définissez immédiatement un mot de passe personnel ci-dessous : il est enregistré <b>haché (SHA-256)</b> sur cet appareil, jamais en clair.</div>`:`<div class="notice"><b>Mot de passe personnel actif.</b> Il est enregistré haché (SHA-256) uniquement sur cet appareil.</div>`}
      <div class="seller-grid"><div class="field"><label>Identifiant admin</label><input id="adminUsernameInput" class="input" value="${esc(state.config.adminUsername||'admin')}" autocomplete="username"></div><div class="field"><label>Mot de passe actuel</label><input id="adminCurrentPw" type="password" class="input" autocomplete="current-password" placeholder="${state.credHash?'Requis pour modifier':'admin1234 par défaut'}"></div></div>
      <div class="seller-grid" style="margin-top:10px"><div class="field"><label>Nouveau mot de passe (8 caractères min.)</label><input id="adminPasswordInput" type="password" class="input" autocomplete="new-password" placeholder="Nouveau mot de passe"></div><div class="field"><label>Confirmer le nouveau mot de passe</label><input id="adminPasswordConfirm" type="password" class="input" autocomplete="new-password" placeholder="Répétez le mot de passe"></div></div>
      <button class="primary-btn" style="margin-top:10px" onclick="saveAdminCredentials()">Enregistrer les identifiants</button>
      <div class="help-text">Accès discret : index.html#admin ou Ctrl+Shift+A. Verrouillage automatique 5 min. après 5 échecs ; session 45 min. d'inactivité. Les identifiants ne sont <b>jamais envoyés à Supabase</b>.</div></div>
    <div class="stats-grid">${[['Chambres',state.rooms.length],['Catégories',state.categories.length],['Offres',state.offers.length],['Services',state.services.length],['Actualités',state.news.length],['Sections carte',menuSections().length],['Plats & boissons',menuSections().reduce((a,s)=>a+(s.items||[]).length,0)]].map(([l,v])=>`<div class="stat"><strong>${v}</strong><span>${l}</span></div>`).join('')}</div>
    <div class="seller-card"><h3>Demandes de réservation (cet appareil)</h3>
      <p class="summary-note">Historique local des demandes envoyées depuis ce navigateur (jamais envoyé à Supabase). Les demandes arrivent aussi directement sur le WhatsApp de l’hôtel.</p>
      ${(state.bookings||[]).length ? state.bookings.slice(0,10).map(b=>`<div class="booking-hist"><div><strong>${esc(b.firstName||'')} ${esc(b.lastName||'')}</strong><span>${esc(b.roomName||'')} · ${esc(b.checkIn||'')} → ${esc(b.checkOut||'')} · ${Number(b.guests)||1} pers.</span></div><span class="booking-hist-phone">${esc(b.phone||'')}</span></div>`).join('') : '<p class="summary-note">Aucune demande enregistrée sur cet appareil.</p>'}
      ${(state.bookings||[]).length ? `<button class="secondary-btn" style="margin-top:8px" onclick="clearBookings()">Effacer l’historique local</button>` : ''}
    </div>
    <div class="seller-card"><h3>Sauvegarde & transfert</h3><p class="summary-note">Modifications synchronisées automatiquement via Supabase et mises en cache ici (<b>${size} Ko</b>).</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="secondary-btn" onclick="syncToSupabase(true)">Synchroniser</button><button class="primary-btn" onclick="exportJSON()">Exporter (JSON)</button><button class="secondary-btn" onclick="document.getElementById('importInput').click()">Importer JSON</button><button class="danger-btn" onclick="resetDemo()">Réinitialiser</button></div>
      <div class="notice"><b>Accès discret :</b> index.html#admin ou Ctrl+Shift+A, puis identifiants de la section Sécurité.</div></div>
  </div>`;
}
function migrateImagesToStorage(){ if(!supabaseClient||!supabaseClient.storage) return toast('Supabase Storage indisponible'); const total=countBase64Images(); if(!total) return toast('Toutes les images sont déjà optimisées'); if(!confirm(`Migrer ${total} image(s) vers Supabase Storage ?`)) return; showSync(`Migration (0/${total})…`); let done=0,migrated=0; const jobs=[]; eachImageRef((o,k)=>{ if(isDataImage(o[k])) jobs.push({o,k}); });
  (async()=>{ for(const j of jobs){ const u = await uploadDataUrlToStorage(j.o[j.k],'misc'); done++; showSync(`Migration (${done}/${jobs.length})…`); if(u !== j.o[j.k]){ j.o[j.k] = u; migrated++; } } if(migrated>0){ syncToSupabase(true); writeLocalCache(); renderSeller(); renderClient(); toast(`${migrated}/${jobs.length} image(s) migrée(s)`); } else { hideSync(); toast('Échec — vérifiez les policies INSERT sur store-images'); } })();
}
async function saveAdminCredentials(){
  const u = document.getElementById('adminUsernameInput').value.trim();
  const cur = document.getElementById('adminCurrentPw').value;
  const p1 = document.getElementById('adminPasswordInput').value;
  const p2 = document.getElementById('adminPasswordConfirm').value;
  if(!u) return toast('Identifiant obligatoire');
  // Vérification du mot de passe actuel
  let ok = false;
  try{
    if(state.credHash){
      if(!cur) return toast('Saisissez votre mot de passe actuel');
      ok = await verifyAdminPassword(String(state.config.adminUsername||'admin'), cur);
    } else {
      ok = (cur === '' || cur === 'admin1234');
    }
  }catch(e){ ok = false; }
  if(!ok) return toast('Mot de passe actuel incorrect');
  if(p1 || p2){
    if(p1.length < 8) return toast('Nouveau mot de passe : 8 caractères minimum');
    if(p1 === 'admin1234') return toast('Choisissez un autre mot de passe que celui par défaut');
    if(p1 !== p2) return toast('Les deux mots de passe ne correspondent pas');
    const salt = randomToken().slice(0,16);
    state.credSalt = salt; state.credHash = await hashPassword(p1, salt);
  }
  state.config.adminUsername = u;
  saveCredentials();
  delete state.config.adminPassword;
  writeLocalCache();
  touchAdminSession();
  renderSeller();
  toast(state.credHash ? (p1 ? 'Mot de passe haché et enregistré' : 'Identifiant enregistré') : 'Identifiant enregistré');
}
function exportJSON(){ const {adminUsername,adminPassword,...config}=state.config||{}; const safe={version:STATE_VERSION,exportedAt:new Date().toISOString(),config,categories:state.categories,rooms:state.rooms,offers:state.offers,services:state.services,news:state.news,menu:state.menu,location:state.location}; const blob=new Blob([JSON.stringify(safe,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=(state.config.hotelName||'hotel').replace(/[^a-z0-9]+/gi,'_')+'_backup_'+new Date().toISOString().slice(0,10)+'.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000); toast('Fichier JSON exporté'); }
function importJSON(input){ const file=input.files&&input.files[0]; if(!file) return; const reader=new FileReader(); reader.onload=async()=>{ try{ const parsed=JSON.parse(reader.result); if(!parsed||typeof parsed!=='object') throw new Error(); if(parsed.config&&typeof parsed.config==='object'){ delete parsed.config.adminUsername; delete parsed.config.adminPassword; } applyIncomingState(parsed); applyAccentColor(state.config.accentColor||''); activeCat='all'; editingRoomId=null; if(countBase64Images()>0&&supabaseClient&&supabaseClient.storage){ toast('Optimisation des images…'); await migrateImagesToStorageSilent(); } await syncToSupabase(true); writeLocalCache(); renderSeller(); renderClient(); toast('Données importées et synchronisées'); }catch(e){ toast('Fichier JSON invalide'); } input.value=''; }; reader.readAsText(file); }
function clearBookings(){ if(!confirm('Effacer l’historique local des demandes ?')) return; state.bookings=[]; persist(false); renderSeller(); toast('Historique local effacé'); }
async function resetDemo(){ if(!confirm('Réinitialiser toutes les données avec la démo AZUR HÔTEL ? Les identifiants admin sont conservés.')) return; const h=state.credHash, s=state.credSalt; state=clone(DEFAULT_STATE); state.credHash=h; state.credSalt=s; activeCat='all'; editingRoomId=null; applyAccentColor(''); saveCredentials(); save(true); renderSeller(); toast('Démo réinitialisée'); }

/* ---------------- INIT ---------------- */
function handleAdminRoute(){ if(!location.href.includes('#admin')) return; if(isAdminSession()) openSeller(); else setTimeout(openPin,180); }
window.addEventListener('hashchange',handleAdminRoute);
function checkAppVersion(){ const stored=safeGet(APP_VERSION_KEY); if(stored&&stored!==String(STATE_VERSION)) document.getElementById('versionBar')?.classList.remove('hidden'); try{ localStorage.setItem(APP_VERSION_KEY,String(STATE_VERSION)); }catch(e){} }
function hideBootLoader(){ const el=document.getElementById('bootLoader'); if(!el||el.classList.contains('boot-done')) return; el.classList.add('boot-done'); setTimeout(()=>el.remove(),220); }
function preloadImage(src,timeoutMs=12000){ return new Promise(resolve=>{ if(!src||String(src).startsWith('data:')) return resolve(); let done=false; const f=()=>{ if(done) return; done=true; clearTimeout(t); resolve(); }; const t=setTimeout(f,timeoutMs); const img=new Image(); img.onload=f; img.onerror=f; img.src=src; }); }
async function preloadCriticalImages(){ const loader=document.getElementById('bootLoader'); if(!loader||loader.classList.contains('boot-done')) return; const urls=[]; const add=u=>{ if(u&&!urls.includes(u)) urls.push(u); }; add(state.config?.heroImage); add(state.config?.about?.image); add(state.config?.bannerTwoImage); if(state.config?.introEnabled) add(state.config?.introBackgroundImage); await Promise.all(urls.map(u=>preloadImage(u,12000))); }

load();
applyAccentColor(state.config.accentColor||'');
renderClient();
showIntro();
initReveals();
initOverlayFocusTrap();
checkAppVersion();
if('MutationObserver' in window){ const m=new MutationObserver(()=>initReveals()); m.observe(document.body,{childList:true,subtree:true}); }
handleAdminRoute();
setTimeout(hideBootLoader, SYNC_TIMEOUT_MS+500);
preloadCriticalImages().then(hideBootLoader);
loadFromSupabase();

window.addEventListener('scroll', () => { const h = document.getElementById('siteHeader'); if(h) h.classList.toggle('is-stuck', window.scrollY > 6); }, {passive:true});
document.addEventListener('keydown', e => {
  if(e.ctrlKey && e.shiftKey && (e.key==='a'||e.key==='A')){ e.preventDefault(); openPin(); return; }
  if(e.key==='Escape'){ hideIntro(); closeRoom(); closeContactChoice(); closeReserve(); closePin(); closeMenu(); closeLegal(); closeGallery(); }
});
document.addEventListener('click', e => { if(!suppressPhotoClick) return; if(e.target.closest?.('.room-photo, .modal-photo-wrap')){ e.preventDefault(); e.stopPropagation(); suppressPhotoClick=false; } }, true);
