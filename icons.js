/* Locorent – schlichte Linien-Icons statt bunter Emojis (Dezember 2026)
   Ersetzt bekannte Emojis in der Oberfläche automatisch durch SVG-Icons im Locorent-Stil.
   Texte von Nutzern (Chat, Beschreibungen, Bewertungen …) bleiben unverändert.
   Die Icons sind im Stil von Lucide (ISC-Lizenz) selbst gezeichnet und liegen in dieser Datei –
   es wird nichts von fremden Servern geladen. */
(() => {
  'use strict';
  const P = {
    qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5H14zM20 14v2.5M14 20h2.5M20 20h-1"/>',
    book: '<path d="M12 6.5C10 5 7 4.5 4 5v13.5c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5V20"/>',
    package: '<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9M7.8 5.3l8.4 4.5"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    truck: '<path d="M2.5 6h11v10h-11z"/><path d="M13.5 9.5h4l3 3.5v3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    euro: '<path d="M17.5 6.5A7 7 0 1 0 17.5 17.5"/><path d="M4 10h9M4 14h9"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6.5 15h4"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16.5 9.5"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    chat: '<path d="M20.5 12a8.5 8.5 0 0 1-12.3 7.6L3.5 20.5l1-4.4A8.5 8.5 0 1 1 20.5 12z"/>',
    handshake: '<path d="M11 17.5l1.6 1.4a1.6 1.6 0 0 0 2.3-2.3"/><path d="M14.9 16.6l1.2 1.1a1.6 1.6 0 0 0 2.3-2.3L14 11l-2.6 2.2a2 2 0 0 1-2.7-3L12 7.3a3 3 0 0 1 3.6-.3L21 10"/><path d="M3 10.2l4.2-3.6a3 3 0 0 1 2.9-.5M3 10.2V15l4 3.6a1.6 1.6 0 0 0 2.3-2.3"/>',
    camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>',
    pencil: '<path d="M4 20h4L19.5 8.5a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M14 6l4 4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    hourglass: '<path d="M6.5 3h11M6.5 21h11M7.5 3v3.2a4.5 4.5 0 0 0 2 3.8L12 12l2.5-2a4.5 4.5 0 0 0 2-3.8V3M7.5 21v-3.2a4.5 4.5 0 0 1 2-3.8L12 12l2.5 2a4.5 4.5 0 0 1 2 3.8V21"/>',
    party: '<path d="M4 20l4.5-13 8.5 8.5z"/><path d="M14 4.5c.6 1.6.1 2.6-1 3.5M19.5 10c-1.6-.6-2.6-.1-3.5 1M17 3.5v.01M20.5 7v.01M20 14v.01"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M8.5 14.5A6 6 0 1 1 15.5 14.5c-.8.7-1.2 1.4-1.3 2.5H9.8c-.1-1.1-.5-1.8-1.3-2.5z"/>',
    zap: '<path d="M13 2.5L4.5 14H11l-1 7.5L18.5 10H12z"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.7 3.5M6.6 6.7A16.5 16.5 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.6-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
    alert: '<path d="M12 3.5L2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    home: '<path d="M3.5 11L12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5M10 20v-5.5h4V20"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
    clipboard: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 13.5h6M9 17h4"/>',
    leaf: '<path d="M5 19c0-8 5-13.5 15-14-.5 10-6 15-14 15"/><path d="M5 19c3-4 6-6.5 9.5-8.5"/>',
    wrench: '<path d="M14.5 5.5a4.5 4.5 0 0 0-5.7 5.7L3.5 16.5 7.5 20.5l5.3-5.3a4.5 4.5 0 0 0 5.7-5.7l-2.8 2.8-2.9-.6-.6-2.9z"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    unlock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 7.7-1.5"/>',
    key: '<circle cx="7.5" cy="12" r="4.2"/><circle cx="7.5" cy="12" r="1.3"/><path d="M11.7 12H21M17.2 12v3.6M20.2 12v2.6"/>',
    flag: '<path d="M5 21V4M5 4.5h11.5l-2 4 2 4H5"/>',
    sparkles: '<path d="M11 3.5l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    building: '<path d="M4.5 21V4.5h10V21M14.5 9h5v12M3 21h18"/><path d="M8 8h3M8 11.5h3M8 15h3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5L12 13l8.5-6.5"/>',
    map: '<path d="M9 4.5L3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5z"/><path d="M9 4.5v13M15 6.5v13"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20.5 20.5l-4.8-4.8"/>',
    hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5M14 10.5V5.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.6-2.2L3 16.2a1.5 1.5 0 0 1 2.3-2L8 16"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    award: '<circle cx="12" cy="9" r="5.5"/><path d="M8.8 13.5L7.5 21l4.5-2.5 4.5 2.5-1.3-7.5"/>',
    file: '<path d="M6 3h8.5L19 7.5V21H6z"/><path d="M14 3v5h5M9 12.5h6M9 16h6"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="9.5" r="1.8"/><path d="M20.5 15.5l-5-5L5 19.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    printer: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14.5h10V21H7z"/>',
    gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8S10.5 3.5 8 4.5 9 8 12 8zM12 8s1.5-4.5 4-3.5S15 8 12 8z"/>',
    cart: '<circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/><path d="M2.5 3.5h3l2.5 12.5h11l2-8.5H6.5"/>',
    share: '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M5 12.5V20h14v-7.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/>',
    trash: '<path d="M4 6.5h16M9.5 6.5V4h5v2.5M6 6.5l1 14h10l1-14M10 10.5v6M14 10.5v6"/>',
    chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>',
    thumb: '<path d="M7.5 10.5v10h-4v-10zM7.5 10.5L11.5 3a2.5 2.5 0 0 1 2.5 2.8L13.5 9h5.3a2 2 0 0 1 2 2.4l-1.5 7.5a2 2 0 0 1-2 1.6H7.5"/>',
    thumbdown: '<path d="M7.5 13.5v-10h-4v10zM7.5 13.5L11.5 21a2.5 2.5 0 0 0 2.5-2.8L13.5 15h5.3a2 2 0 0 0 2-2.4l-1.5-7.5a2 2 0 0 0-2-1.6H7.5"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    bug: '<rect x="7" y="7.5" width="10" height="13" rx="5"/><path d="M12 11v9.5M3.5 13.5H7M17 13.5h3.5M4.5 8.5l3 1.5M19.5 8.5l-3 1.5M4.5 19l3-2M19.5 19l-3-2M9.5 7.5a2.5 2.5 0 0 1 5 0"/>',
    heart: '<path d="M12 20s-7.5-4.6-9.5-9.2C1 7.4 2.8 4 6.1 4c2 0 3.3 1.1 4.1 2.4h1.6C12.6 5.1 14 4 16 4c3.3 0 5 3.4 3.5 6.8C19.5 15.4 12 20 12 20z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.01"/>',
    flame: '<path d="M12 21a6.5 6.5 0 0 0 6.5-6.5c0-4.5-4-6.5-4.5-11-2.5 2-4 4.5-3.5 7.5-1.5-.5-2.5-2-2.5-3.5-1.5 1.5-2.5 4-2.5 7A6.5 6.5 0 0 0 12 21z"/>',
    repeat: '<path d="M17 2.5l3.5 3.5L17 9.5"/><path d="M20.5 6H8a4.5 4.5 0 0 0-4.5 4.5v1M7 21.5L3.5 18 7 14.5"/><path d="M3.5 18H16a4.5 4.5 0 0 0 4.5-4.5v-1"/>',
    tag: '<path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8a1.5 1.5 0 0 1 0 2.1l-7 7a1.5 1.5 0 0 1-2.1 0z"/><circle cx="8" cy="8" r="1.5"/>',
    folder: '<path d="M3 6.5a1.5 1.5 0 0 1 1.5-1.5h5l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18h2"/>',
    laptop: '<rect x="4.5" y="5" width="15" height="10.5" rx="1.5"/><path d="M2.5 19h19"/>',
    bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/>',
    car: '<path d="M4.5 16.5v-4l2-5h11l2 5v4z"/><path d="M4.5 12.5h15"/><circle cx="8" cy="16.5" r="1.8"/><circle cx="16" cy="16.5" r="1.8"/>',
    tent: '<path d="M2.5 20.5L12 4l9.5 16.5z"/><path d="M12 4v16.5M9 20.5l3-5.5 3 5.5"/>',
    music: '<path d="M9 18V5.5l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    bike: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7.5h5.5L18 16M10 8.5L12.5 16H6M14 5.5h2.5"/>',
    game: '<path d="M7 8h10a4.5 4.5 0 0 1 4.4 5.5l-.9 3.8a2 2 0 0 1-3.4.9L15 16H9l-2.1 2.2a2 2 0 0 1-3.4-.9l-.9-3.8A4.5 4.5 0 0 1 7 8z"/><path d="M8 11v3M6.5 12.5h3M15.5 12h.01M17.5 13.5h.01"/>',
    headphones: '<path d="M4 15.5v-3a8 8 0 0 1 16 0v3"/><rect x="3.5" y="14.5" width="4.5" height="6" rx="1.5"/><rect x="16" y="14.5" width="4.5" height="6" rx="1.5"/>',
    projector: '<rect x="2.5" y="8" width="19" height="9" rx="2"/><circle cx="15.5" cy="12.5" r="2.5"/><path d="M6 12.5h3M5 17v2M19 17v2"/>',
    wave: '<path d="M2.5 15c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 3-1.5M2.5 19c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 3-1.5"/><path d="M12 11V3.5L18 9H12"/>',
    baby: '<circle cx="12" cy="7.5" r="4"/><path d="M6 21v-4a6 6 0 0 1 12 0v4M10.5 7.5h.01M13.5 7.5h.01"/>',
    scissors: '<circle cx="6" cy="6.5" r="2.5"/><circle cx="6" cy="17.5" r="2.5"/><path d="M8 8l12 9M8 16l12-9"/>',
    drone: '<circle cx="5.5" cy="5.5" r="2.5"/><circle cx="18.5" cy="5.5" r="2.5"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M7.5 7.5l2 2M16.5 7.5l-2 2M7.5 16.5l2-2M16.5 16.5l-2-2"/>',
    dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    pan: '<circle cx="10" cy="12" r="6.5"/><path d="M16.5 12h5"/>',
    shirt: '<path d="M8.5 3.5L3 6.5l2 4.5 2-1V20.5h10V10l2 1 2-4.5-5.5-3a3.5 3.5 0 0 1-7 0z"/>',
    bikeMotor: '<circle cx="5.5" cy="16" r="3.5"/><circle cx="18.5" cy="16" r="3.5"/><path d="M5.5 16h6l3-5.5h3M14.5 10.5L12 7H9M18.5 16l-2-5.5"/>',
    guitar: '<path d="M14.5 9.5L20.5 3.5M18.5 2.5l3 3"/><path d="M11 8.5a3.5 3.5 0 0 0-5 .5L4 11a4.6 4.6 0 0 0 0 6.5l2.5 2.5A4.6 4.6 0 0 0 13 20l2-2a3.5 3.5 0 0 0 .5-5 2.8 2.8 0 0 1-4.5-4.5z"/><circle cx="9.5" cy="14.5" r="1.5"/>',
    suitcase: '<rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V4.5h6V7M8 7v13M16 7v13"/>',
    dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/>',
    ball: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 2.9-1.5 4.6h-5L8 10.4z"/><path d="M12 3v4.5M16 10.4l4.3-1.5M14.5 15l2.7 3.8M9.5 15l-2.7 3.8M8 10.4L3.7 8.9"/>',
    paw: '<circle cx="6.5" cy="10.5" r="1.8"/><circle cx="10" cy="6" r="1.8"/><circle cx="14" cy="6" r="1.8"/><circle cx="17.5" cy="10.5" r="1.8"/><path d="M8 17.5c0-3 2-5.5 4-5.5s4 2.5 4 5.5a2.5 2.5 0 0 1-2.5 2.5h-3A2.5 2.5 0 0 1 8 17.5z"/>',
    ski: '<circle cx="15" cy="4.5" r="1.8"/><path d="M3 15.5l17.5 5M8.5 11l3-3 3 2.5-2.5 3 3 3.5M11.5 8l-4.5.5"/>',
    van: '<path d="M2.5 16.5V7.5a1.5 1.5 0 0 1 1.5-1.5h11l4 4.5 2.5 1v5z"/><path d="M15 6v5h6M2.5 11h12.5"/><circle cx="7" cy="16.5" r="1.8"/><circle cx="17" cy="16.5" r="1.8"/>',
    beach: '<path d="M3 20.5h18M12 20.5L9 9M4 9.5a8.5 8.5 0 0 1 14-3z"/><path d="M9 9l-5 .5M9 9l9-2.5"/>',
    spa: '<path d="M12 20.5c-4.5 0-8.5-3-8.5-8 3.5 0 6.5 1.5 8.5 4.5 2-3 5-4.5 8.5-4.5 0 5-4 8-8.5 8z"/><path d="M12 17c-2-3.5-2-7.5 0-11.5 2 4 2 8 0 11.5z"/>',
    drop: '<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z"/>',
    grid: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17.5v.01"/>',
    logout: '<path d="M14.5 4h3.5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3.5M9.5 16l4-4-4-4M13.5 12H4"/>',
    copy2: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>',
    pause: '<circle cx="12" cy="12" r="9"/><path d="M9.8 8.8v6.4M14.2 8.8v6.4"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="M10.2 8.6l5.3 3.4-5.3 3.4z"/>',
    heli: '<path d="M3 4.5h18M12 4.5v3"/><path d="M5 12.5a4.5 4.5 0 0 1 4.5-5h4.5a5 5 0 0 1 5 5v1.5H9.5A4.5 4.5 0 0 1 5 12.5z"/><path d="M18.5 12.5h3M7 18.5h10M10 14v4.5M15 14v4.5"/>'
  };
  // Emoji → Icon. Emojis ohne Eintrag bleiben stehen; Einträge mit '' werden still entfernt.
  const MAP = {
    '🔳': 'qr', '📚': 'book', '📖': 'book', '📦': 'package', '📍': 'pin', '🚚': 'truck', '🚛': 'truck', '💶': 'euro', '💸': 'euro', '💳': 'card', '✅': 'check',
    '📅': 'calendar', '💬': 'chat', '🤝': 'handshake', '📷': 'camera', '📸': 'camera', '📝': 'pencil', '✏': 'pencil', '✍': 'pencil',
    '⏳': 'hourglass', '⌛': 'hourglass', '🕒': 'clock', '⏰': 'clock', '🎉': 'party', '💡': 'bulb', '⚡': 'zap', '👁': 'eye', '🙈': 'eyeoff',
    '🔗': 'link', '⚠': 'alert', '🏠': 'home', '⭐': 'star', '📋': 'clipboard', '🌿': 'leaf', '🌱': 'leaf', '♻': 'repeat', '💚': 'heart',
    '🔧': 'wrench', '🔨': 'wrench', '🧰': 'wrench', '🔒': 'lock', '🔓': 'unlock', '🔑': 'key', '🏁': 'flag', '🚩': 'flag', '✨': 'sparkles',
    '🏢': 'building', '👤': 'user', '✉': 'mail', '📧': 'mail', '📨': 'mail', '📬': 'mail', '🗺': 'map', '🧭': 'map', '🔍': 'search', '🔎': 'search',
    '🙋': 'hand', '👋': 'hand', '☝': 'info', '🛡': 'shield', '🏅': 'award', '🏆': 'award', '🥇': 'award', '🥈': 'award', '🥉': 'award',
    '📄': 'file', '🧾': 'file', '📜': 'file', '🖼': 'image', '➕': 'plus', '🖨': 'printer', '🎁': 'gift', '🛒': 'cart', '📤': 'share',
    '🌍': 'globe', '🗑': 'trash', '📊': 'chart', '📉': 'chart', '⚙': 'settings', '🎛': 'settings', '👍': 'thumb', '👎': 'thumbdown',
    '🚫': 'ban', '🐞': 'bug', '❤': 'heart', '🔥': 'flame', '🔁': 'repeat', '🏷': 'tag', '🗂': 'folder', '🌙': 'moon', '📱': 'phone',
    '⧉': 'copy2', '⏸': 'pause', '▶': 'play', '⏱': 'clock', 'ℹ': 'info', '💻': 'laptop', '🎒': 'bag', '⚪': '',
    // Kategorien
    '⛺': 'tent', '🚗': 'car', '🎧': 'headphones', '🛶': 'wave', '🚲': 'bike', '🎮': 'game', '🍼': 'baby', '✂': 'scissors', '💆': 'spa',
    '🚁': 'drone', '🏋': 'dumbbell', '🍳': 'pan', '👗': 'shirt', '🏍': 'bikeMotor', '🎸': 'guitar', '🧳': 'suitcase', '🎲': 'dice',
    '⚽': 'ball', '🐾': 'paw', '⛷': 'ski', '🚐': 'van', '📽': 'projector', '🏖': 'beach', '🎵': 'music', '🆘': 'alert', '🆓': 'tag', '💦': 'drop', '💧': 'drop'
  };
  const keys = Object.keys(MAP).sort((a, b) => b.length - a.length);
  const RE = new RegExp('(' + keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\uFE0F?', 'g');
  const TEST = new RegExp(RE.source);
  // Hier stehen Texte von Nutzern – nichts anfassen
  const SKIP = '.bubble, .preview, .p-chat #quick, .desc, .bio, .bnote, .reply, .review p, .rcomment, .qcomment, [data-noicons], textarea, input, select, option, script, style, svg, code, pre, title, noscript';
  const svg = (name) => `<svg class="lri lri-${name}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[name]}</svg>`;

  function fixText(node) {
    const t = node.nodeValue;
    if (!t || !TEST.test(t)) return;
    const el = node.parentElement;
    if (!el || el.closest(SKIP)) return;
    const html = t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
      .replace(RE, (m, e) => { const n = MAP[e]; return n ? svg(n) : ''; })
      .replace(/^\s+(?=<svg)/, '');
    const tpl = document.createElement('template');
    tpl.innerHTML = html.replace(/^ /, ''); // ein führendes Leerzeichen nach entferntem Emoji weg
    const made = [...tpl.content.querySelectorAll('svg')];
    node.replaceWith(tpl.content);
    tint(made);
  }
  // Auf dunkler Schrift (normaler Text) werden die Icons grün, auf farbigen Knöpfen und Hinweisen behalten sie die Schriftfarbe
  function tint(list) {
    list.forEach(sv => {
      const p = sv.parentElement; if (!p) return;
      const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(getComputedStyle(p).color);
      if (!m) return;
      const [r, g, b] = [+m[1], +m[2], +m[3]];
      const dark = r + g + b < 260, grayish = Math.max(r, g, b) - Math.min(r, g, b) < 60;
      if (dark && grayish) sv.classList.add('lri-g');
    });
  }
  // In Auswahllisten und Attributen geht kein Bild: dort nur das Emoji entfernen
  const strip = (s) => s.replace(RE, '').replace(/\s{2,}/g, ' ').replace(/^\s+/, '');
  function fixAttrs(root) {
    const els = root.querySelectorAll ? root.querySelectorAll('option, [placeholder], [aria-label], [title]') : [];
    const one = (el) => {
      if (el.closest && el.closest('[data-noicons]')) return;
      if (el.tagName === 'OPTION' && TEST.test(el.textContent)) el.textContent = strip(el.textContent);
      ['placeholder', 'aria-label', 'title'].forEach(a => { const v = el.getAttribute && el.getAttribute(a); if (v && TEST.test(v)) el.setAttribute(a, strip(v)); });
    };
    if (root.nodeType === 1) one(root);
    els.forEach(one);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { fixText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && root.closest(SKIP) && root.tagName !== 'SELECT') { fixAttrs(root); return; }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const list = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) if (TEST.test(n.nodeValue)) list.push(n);
    list.forEach(fixText);
    fixAttrs(root);
  }
  let busy = false;
  const mo = new MutationObserver((muts) => {
    if (busy) return;
    busy = true;
    try {
      for (const m of muts) {
        if (m.type === 'characterData') fixText(m.target);
        else if (m.type === 'attributes') fixAttrs(m.target);
        else m.addedNodes.forEach(walk);
      }
    } finally { mo.takeRecords(); busy = false; }
  });
  const css = document.createElement('style');
  css.textContent = '.lri{display:inline-block;width:1.12em;height:1.12em;vertical-align:-0.2em;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none;overflow:visible}.lri-g{color:#1f7a3a}.lri+.lri{margin-left:.15em}';
  (document.head || document.documentElement).appendChild(css);
  function start() {
    walk(document.body);
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title'] });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
  window.lrIcon = (name) => (P[name] ? svg(name) : '');
})();
