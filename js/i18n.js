const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'pt', name: 'Português' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'it', name: 'Italiano' },
  { code: 'ru', name: 'Русский' }
];

const I18N = {
  en: {
    settings: 'Settings', language: 'Language', close: 'Close',
    title: '🏁 Pit Wall GP – 2025',
    intro: 'Practice → Qualifying → Race. Changing weather, AI engineer, pits and 5 compounds.',
    lastGrid: 'Last quali grid saved – race can start from that order.',
    circuit: 'Circuit', laps: 'Race laps (1–200)', team: 'Your team', grid: 'Grid if no quali',
    pole: 'Pole', practice: 'Free Practice', qualifying: 'Qualifying', race: 'Race',
    practiceTime: 'Free Practice (5 min)', qualifyingTime: 'Qualifying (5 min)',
    weekend: 'Weekend:', weekendHelp: 'Practice to learn the track · Quali sets the grid · Race uses that grid (or the start slot if you skip quali).',
    drive: 'Drive:', driveHelp: '↑/W gas · ↓/S brake · ←→/AD steer · P pit · 1–5 tyres · F DRS · E ERS. Esc ends practice/quali early.',
    raceResults: '🏆 Race Results', raceAgain: 'Race again', menu: 'Menu',
    qualifyingResults: '🏁 Qualifying Results', practiceResults: '🔧 Practice Results',
    driver: 'Driver', best: 'Best', startFromGrid: 'Start race from this grid',
    goQualifying: 'Go to Qualifying', yourBest: 'Your best:',
    startPosition: 'You start the race from', dryTrack: 'Dry track',
    wetTrack: 'Wet track, drizzle falling', heavyRain: 'Standing water, heavy rain',
    dryTyreHint: 'Slicks (Soft/Med/Hard) for dry · Inter for light rain · Wet for heavy rain.',
    chooseCompound: 'Choose compound (keys 1–5). Soft is usually best in quali when dry.',
    confirmFormation: 'Confirm – formation lap (Enter)', confirmStart: 'Confirm – start (Enter)',
    skipFormation: 'Skip formation lap · tyres warmed', weatherDry: 'Dry',
    weatherLightRain: 'Light Rain', weatherHeavyRain: 'Heavy Rain',
    formationLap: 'FORMATION LAP · tyres warming', gridSoon: 'GRID · lights soon',
    lap: 'LAP', night: 'NIGHT', cold: 'COLD', hot: 'HOT', inWindow: 'IN WINDOW',
    pitOff: 'PIT OFF (P to arm)', last: 'Last', damage: 'Damage',
    garageQuali: 'QUALI – GARAGE', garagePractice: 'PRACTICE – GARAGE',
    leavePits: '↑ leave pits   ·   L refresh debrief', lapTimes: 'LAP TIMES',
    noneYet: '— none yet —', sectors: 'sectors', startingGrid: 'STARTING GRID',
    order: 'ORDER', radio: '📻 RADIO',
    tyreSoft: 'Soft', tyreMedium: 'Medium', tyreHard: 'Hard', tyreInter: 'Inter', tyreWet: 'Wet'
  },
  pt: {
    settings: 'Configurações', language: 'Idioma', close: 'Fechar',
    title: '🏁 Pit Wall GP – 2025',
    intro: 'Treino → Classificação → Corrida. Clima variável, engenheiro com IA, pit stops e 5 compostos.',
    lastGrid: 'Último grid da classificação salvo – a corrida pode começar nessa ordem.',
    circuit: 'Circuito', laps: 'Voltas da corrida (1–200)', team: 'Sua equipe', grid: 'Grid sem classificação',
    pole: 'Pole', practice: 'Treino livre', qualifying: 'Classificação', race: 'Corrida',
    practiceTime: 'Treino livre (5 min)', qualifyingTime: 'Classificação (5 min)',
    weekend: 'Etapa:', weekendHelp: 'Treine para conhecer a pista · A classificação define o grid · A corrida usa esse grid (ou a posição escolhida se pular a classificação).',
    drive: 'Pilotagem:', driveHelp: '↑/W acelerar · ↓/S frear · ←→/AD virar · P box · 1–5 pneus · F DRS · E ERS. Esc encerra treino/classificação.',
    raceResults: '🏆 Resultados da corrida', raceAgain: 'Correr novamente', menu: 'Menu',
    qualifyingResults: '🏁 Resultado da classificação', practiceResults: '🔧 Resultado do treino',
    driver: 'Piloto', best: 'Melhor', startFromGrid: 'Iniciar corrida deste grid',
    goQualifying: 'Ir para a classificação', yourBest: 'Seu melhor:',
    startPosition: 'Você largará em', dryTrack: 'Pista seca',
    wetTrack: 'Pista molhada, garoa', heavyRain: 'Água acumulada, chuva forte',
    dryTyreHint: 'Pneus slick (Macio/Médio/Duro) no seco · Intermediário com chuva leve · Chuva com chuva forte.',
    chooseCompound: 'Escolha o composto (teclas 1–5). Macio costuma ser melhor na classificação no seco.',
    confirmFormation: 'Confirmar – volta de formação (Enter)', confirmStart: 'Confirmar – iniciar (Enter)',
    skipFormation: 'Pular volta de formação · pneus aquecidos', weatherDry: 'Seco',
    weatherLightRain: 'Chuva leve', weatherHeavyRain: 'Chuva forte',
    formationLap: 'VOLTA DE FORMAÇÃO · pneus aquecendo', gridSoon: 'GRID · largada em breve',
    lap: 'VOLTA', night: 'NOITE', cold: 'FRIOS', hot: 'QUENTES', inWindow: 'NA FAIXA IDEAL',
    pitOff: 'BOX DESATIVADO (P para ativar)', last: 'Última', damage: 'Danos',
    garageQuali: 'CLASSIFICAÇÃO – BOX', garagePractice: 'TREINO – BOX',
    leavePits: '↑ sair dos boxes   ·   L atualizar análise', lapTimes: 'TEMPOS DE VOLTA',
    noneYet: '— nenhum ainda —', sectors: 'setores', startingGrid: 'GRID DE LARGADA',
    order: 'ORDEM', radio: '📻 RÁDIO',
    tyreSoft: 'Macio', tyreMedium: 'Médio', tyreHard: 'Duro', tyreInter: 'Intermediário', tyreWet: 'Chuva'
  },
  es: {
    settings: 'Ajustes', language: 'Idioma', close: 'Cerrar',
    title: '🏁 Pit Wall GP – 2025',
    intro: 'Práctica → Clasificación → Carrera. Clima variable, ingeniero con IA, boxes y 5 compuestos.',
    lastGrid: 'Última parrilla de clasificación guardada: la carrera puede empezar en ese orden.',
    circuit: 'Circuito', laps: 'Vueltas de carrera (1–200)', team: 'Tu equipo', grid: 'Parrilla sin clasificación',
    pole: 'Pole', practice: 'Práctica libre', qualifying: 'Clasificación', race: 'Carrera',
    practiceTime: 'Práctica libre (5 min)', qualifyingTime: 'Clasificación (5 min)',
    weekend: 'Fin de semana:', weekendHelp: 'Practica para aprender el circuito · La clasificación establece la parrilla · La carrera usa esa parrilla (o la posición elegida si omites la clasificación).',
    drive: 'Conducción:', driveHelp: '↑/W acelerar · ↓/S frenar · ←→/AD girar · P boxes · 1–5 neumáticos · F DRS · E ERS. Esc termina práctica/clasificación.',
    raceResults: '🏆 Resultados de carrera', raceAgain: 'Correr de nuevo', menu: 'Menú',
    qualifyingResults: '🏁 Resultados de clasificación', practiceResults: '🔧 Resultados de práctica',
    driver: 'Piloto', best: 'Mejor', startFromGrid: 'Iniciar carrera desde esta parrilla',
    goQualifying: 'Ir a clasificación', yourBest: 'Tu mejor tiempo:',
    startPosition: 'Empiezas la carrera en', dryTrack: 'Pista seca',
    wetTrack: 'Pista mojada, llovizna', heavyRain: 'Agua acumulada, lluvia intensa',
    dryTyreHint: 'Slicks (Blandos/Medios/Duros) en seco · Intermedios con lluvia ligera · Lluvia con lluvia intensa.',
    chooseCompound: 'Elige compuesto (teclas 1–5). Los blandos suelen ser mejores en clasificación en seco.',
    confirmFormation: 'Confirmar – vuelta de formación (Enter)', confirmStart: 'Confirmar – empezar (Enter)',
    skipFormation: 'Saltar vuelta de formación · neumáticos calentados', weatherDry: 'Seco',
    weatherLightRain: 'Lluvia ligera', weatherHeavyRain: 'Lluvia intensa',
    formationLap: 'VUELTA DE FORMACIÓN · neumáticos calentándose', gridSoon: 'PARRILLA · salida pronto',
    lap: 'VUELTA', night: 'NOCHE', cold: 'FRÍOS', hot: 'CALIENTES', inWindow: 'EN TEMPERATURA',
    pitOff: 'BOX DESACTIVADO (P para activar)', last: 'Última', damage: 'Daños',
    garageQuali: 'CLASIFICACIÓN – BOXES', garagePractice: 'PRÁCTICA – BOXES',
    leavePits: '↑ salir de boxes   ·   L actualizar análisis', lapTimes: 'TIEMPOS DE VUELTA',
    noneYet: '— ninguno todavía —', sectors: 'sectores', startingGrid: 'PARRILLA DE SALIDA',
    order: 'ORDEN', radio: '📻 RADIO',
    tyreSoft: 'Blandos', tyreMedium: 'Medios', tyreHard: 'Duros', tyreInter: 'Intermedios', tyreWet: 'Lluvia'
  },
  fr: {
    settings: 'Paramètres', language: 'Langue', close: 'Fermer',
    title: '🏁 Pit Wall GP – 2025',
    intro: 'Essais → Qualifications → Course. Météo variable, ingénieur IA, stands et 5 gommes.',
    lastGrid: 'Dernière grille de qualifications enregistrée – la course peut partir dans cet ordre.',
    circuit: 'Circuit', laps: 'Tours de course (1–200)', team: 'Votre équipe', grid: 'Grille sans qualifications',
    pole: 'Pole', practice: 'Essais libres', qualifying: 'Qualifications', race: 'Course',
    practiceTime: 'Essais libres (5 min)', qualifyingTime: 'Qualifications (5 min)',
    weekend: 'Week-end :', weekendHelp: 'Entraînez-vous sur le circuit · Les qualifications définissent la grille · La course utilise cette grille (ou la place choisie si vous ignorez les qualifications).',
    drive: 'Pilotage :', driveHelp: '↑/W accélérer · ↓/S freiner · ←→/AD tourner · P stands · 1–5 pneus · F DRS · E ERS. Échap termine les essais/qualifications.',
    raceResults: '🏆 Résultats de la course', raceAgain: 'Recommencer la course', menu: 'Menu',
    qualifyingResults: '🏁 Résultats des qualifications', practiceResults: '🔧 Résultats des essais',
    driver: 'Pilote', best: 'Meilleur', startFromGrid: 'Lancer la course depuis cette grille',
    goQualifying: 'Passer aux qualifications', yourBest: 'Votre meilleur temps :',
    startPosition: 'Vous prendrez le départ en', dryTrack: 'Piste sèche',
    wetTrack: 'Piste mouillée, bruine', heavyRain: 'Eau stagnante, fortes pluies',
    dryTyreHint: 'Slicks (Tendres/Médiums/Durs) sur le sec · Intermédiaires sous pluie légère · Pluie sous fortes pluies.',
    chooseCompound: 'Choisissez un composé (touches 1–5). Les tendres sont souvent meilleurs en qualifications sur le sec.',
    confirmFormation: 'Confirmer – tour de formation (Entrée)', confirmStart: 'Confirmer – démarrer (Entrée)',
    skipFormation: 'Passer le tour de formation · pneus chauffés', weatherDry: 'Sec',
    weatherLightRain: 'Pluie légère', weatherHeavyRain: 'Forte pluie',
    formationLap: 'TOUR DE FORMATION · pneus en chauffe', gridSoon: 'GRILLE · départ imminent',
    lap: 'TOUR', night: 'NUIT', cold: 'FROIDS', hot: 'CHAUDS', inWindow: 'À TEMPÉRATURE',
    pitOff: 'STANDS INACTIFS (P pour activer)', last: 'Dernier', damage: 'Dégâts',
    garageQuali: 'QUALIFICATIONS – STAND', garagePractice: 'ESSAIS – STAND',
    leavePits: '↑ quitter les stands   ·   L actualiser le bilan', lapTimes: 'TEMPS AU TOUR',
    noneYet: '— aucun pour le moment —', sectors: 'secteurs', startingGrid: 'GRILLE DE DÉPART',
    order: 'ORDRE', radio: '📻 RADIO',
    tyreSoft: 'Tendres', tyreMedium: 'Médiums', tyreHard: 'Durs', tyreInter: 'Intermédiaires', tyreWet: 'Pluie'
  },
  it: {
    settings: 'Impostazioni', language: 'Lingua', close: 'Chiudi',
    title: '🏁 Pit Wall GP – 2025',
    intro: 'Prove → Qualifiche → Gara. Meteo variabile, ingegnere IA, pit stop e 5 mescole.',
    lastGrid: 'Ultima griglia delle qualifiche salvata – la gara può partire in quest’ordine.',
    circuit: 'Circuito', laps: 'Giri di gara (1–200)', team: 'La tua squadra', grid: 'Griglia senza qualifiche',
    pole: 'Pole', practice: 'Prove libere', qualifying: 'Qualifiche', race: 'Gara',
    practiceTime: 'Prove libere (5 min)', qualifyingTime: 'Qualifiche (5 min)',
    weekend: 'Weekend:', weekendHelp: 'Fai pratica sul circuito · Le qualifiche stabiliscono la griglia · La gara usa quella griglia (o la posizione scelta se salti le qualifiche).',
    drive: 'Guida:', driveHelp: '↑/W accelera · ↓/S frena · ←→/AD sterza · P pit · 1–5 gomme · F DRS · E ERS. Esc termina prove/qualifiche.',
    raceResults: '🏆 Risultati della gara', raceAgain: 'Ricomincia la gara', menu: 'Menu',
    qualifyingResults: '🏁 Risultati delle qualifiche', practiceResults: '🔧 Risultati delle prove',
    driver: 'Pilota', best: 'Migliore', startFromGrid: 'Avvia la gara da questa griglia',
    goQualifying: 'Vai alle qualifiche', yourBest: 'Il tuo miglior tempo:',
    startPosition: 'Partirai dalla posizione', dryTrack: 'Pista asciutta',
    wetTrack: 'Pista bagnata, pioggerella', heavyRain: 'Acqua stagnante, pioggia intensa',
    dryTyreHint: 'Slick (Morbide/Medie/Dure) con asciutto · Intermedie con pioggia leggera · Wet con pioggia intensa.',
    chooseCompound: 'Scegli la mescola (tasti 1–5). Le morbide sono spesso le migliori in qualifica sull’asciutto.',
    confirmFormation: 'Conferma – giro di formazione (Invio)', confirmStart: 'Conferma – inizia (Invio)',
    skipFormation: 'Salta il giro di formazione · gomme riscaldate', weatherDry: 'Asciutto',
    weatherLightRain: 'Pioggia leggera', weatherHeavyRain: 'Pioggia intensa',
    formationLap: 'GIRO DI FORMAZIONE · gomme in temperatura', gridSoon: 'GRIGLIA · partenza imminente',
    lap: 'GIRO', night: 'NOTTE', cold: 'FREDDE', hot: 'CALDE', inWindow: 'IN TEMPERATURA',
    pitOff: 'PIT DISATTIVATO (P per attivare)', last: 'Ultimo', damage: 'Danni',
    garageQuali: 'QUALIFICHE – BOX', garagePractice: 'PROVE – BOX',
    leavePits: '↑ esci dai box   ·   L aggiorna il riepilogo', lapTimes: 'TEMPI SUL GIRO',
    noneYet: '— nessuno —', sectors: 'settori', startingGrid: 'GRIGLIA DI PARTENZA',
    order: 'ORDINE', radio: '📻 RADIO',
    tyreSoft: 'Morbide', tyreMedium: 'Medie', tyreHard: 'Dure', tyreInter: 'Intermedie', tyreWet: 'Wet'
  },
  ru: {
    settings: 'Настройки', language: 'Язык', close: 'Закрыть',
    title: '🏁 Pit Wall GP – 2025',
    intro: 'Тренировка → Квалификация → Гонка. Переменная погода, ИИ-инженер, пит-стопы и 5 составов.',
    lastGrid: 'Последняя стартовая решётка сохранена — гонка может начаться в этом порядке.',
    circuit: 'Трасса', laps: 'Круги гонки (1–200)', team: 'Ваша команда', grid: 'Стартовая позиция без квалификации',
    pole: 'Поул', practice: 'Свободная практика', qualifying: 'Квалификация', race: 'Гонка',
    practiceTime: 'Свободная практика (5 мин)', qualifyingTime: 'Квалификация (5 мин)',
    weekend: 'Уик-энд:', weekendHelp: 'Изучите трассу на тренировке · Квалификация определяет стартовую решётку · Гонка проходит по ней (или с выбранной позиции, если пропустить квалификацию).',
    drive: 'Управление:', driveHelp: '↑/W газ · ↓/S тормоз · ←→/AD поворот · P пит-стоп · 1–5 шины · F DRS · E ERS. Esc завершает тренировку/квалификацию.',
    raceResults: '🏆 Результаты гонки', raceAgain: 'Повторить гонку', menu: 'Меню',
    qualifyingResults: '🏁 Результаты квалификации', practiceResults: '🔧 Результаты тренировки',
    driver: 'Пилот', best: 'Лучшее', startFromGrid: 'Начать гонку с этой решётки',
    goQualifying: 'Перейти к квалификации', yourBest: 'Ваш лучший результат:',
    startPosition: 'Вы стартуете с позиции', dryTrack: 'Сухая трасса',
    wetTrack: 'Мокрая трасса, морось', heavyRain: 'Стоячая вода, сильный дождь',
    dryTyreHint: 'Слики (Софт/Медиум/Хард) на сухой трассе · Интермедиум при небольшом дожде · Дождевые при сильном.',
    chooseCompound: 'Выберите состав (клавиши 1–5). Софт обычно лучше для квалификации на сухой трассе.',
    confirmFormation: 'Подтвердить – прогревочный круг (Enter)', confirmStart: 'Подтвердить – старт (Enter)',
    skipFormation: 'Пропустить прогревочный круг · шины прогреты', weatherDry: 'Сухо',
    weatherLightRain: 'Небольшой дождь', weatherHeavyRain: 'Сильный дождь',
    formationLap: 'ПРОГРЕВОЧНЫЙ КРУГ · шины прогреваются', gridSoon: 'СТАРТ · скоро погаснут огни',
    lap: 'КРУГ', night: 'НОЧЬ', cold: 'ХОЛОДНЫЕ', hot: 'ГОРЯЧИЕ', inWindow: 'РАБОЧАЯ ТЕМПЕРАТУРА',
    pitOff: 'ПИТ-СТОП ВЫКЛ. (P — включить)', last: 'Последний', damage: 'Повреждения',
    garageQuali: 'КВАЛИФИКАЦИЯ – БОКСЫ', garagePractice: 'ТРЕНИРОВКА – БОКСЫ',
    leavePits: '↑ выезд из боксов   ·   L обновить разбор', lapTimes: 'ВРЕМЯ КРУГА',
    noneYet: '— пока нет —', sectors: 'секторы', startingGrid: 'СТАРТОВАЯ РЕШЁТКА',
    order: 'ПОРЯДОК', radio: '📻 РАДИО',
    tyreSoft: 'Софт', tyreMedium: 'Медиум', tyreHard: 'Хард', tyreInter: 'Интермедиум', tyreWet: 'Дождевые'
  }
};

let currentLanguage = LANGUAGES.some(language => language.code === localStorage.getItem('pitwall-language'))
  ? localStorage.getItem('pitwall-language')
  : 'en';

function tr(key) {
  return (I18N[currentLanguage] && I18N[currentLanguage][key]) || I18N.en[key] || key;
}

function setLanguage(code) {
  if (!I18N[code]) return;
  currentLanguage = code;
  localStorage.setItem('pitwall-language', code);
  document.documentElement.lang = code;
  const button = document.getElementById('settingsBtn');
  if (button) {
    button.textContent = '⚙ ' + tr('settings');
    button.setAttribute('aria-label', tr('settings'));
  }
}

function tyreName(index) {
  return tr(['tyreSoft', 'tyreMedium', 'tyreHard', 'tyreInter', 'tyreWet'][index] || '');
}

function weatherName(index) {
  return tr(['weatherDry', 'weatherLightRain', 'weatherHeavyRain'][index] || '');
}

setLanguage(currentLanguage);
