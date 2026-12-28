import { Emotion, ReflectCategory } from './emotions';

/**
 * Interface copy in Spanish (default), English and Catalan. Voice from the Stitch design system:
 * quiet, warm, unhurried, sentence case, never clinical. The experience names (Feel, Play,
 * Reflect, Orbit, Flow, Balance) are product names and stay in English, as in Stitch. Questions live in feel-questions.ts and reflect-questions.ts.
 */

export const LANGS = ['es', 'en', 'ca'] as const;
export type Lang = (typeof LANGS)[number];

export const LANG_NAMES: Record<Lang, string> = { en: 'English', es: 'Español', ca: 'Català' };

/** The languages as the compact selector takes them (landing and Home). */
export const LANG_OPTIONS = LANGS.map((value) => ({ value, label: LANG_NAMES[value] }));

const NAMES = {
  feel: 'Feel',
  play: 'Play',
  reflect: 'Reflect',
  orbit: 'Orbit',
  flow: 'Flow',
  balance: 'Balance',
};

const en = {
  names: NAMES,
  tagline: 'A little space for yourself.',
  philosophy: 'Feel more. Do less.',
  titles: {
    home: 'LORE — A little space for yourself.',
    feel: 'Feel — LORE',
    play: 'Play — LORE',
    orbit: 'Orbit — LORE',
    flow: 'Flow — LORE',
    balance: 'Balance — LORE',
    reflect: 'Reflect — LORE',
    notFound: 'Page not found — LORE',
  },
  common: {
    skip: 'Skip to content',
    home: 'Home',
    language: 'Language',
    toLight: 'Switch to light theme',
    toDark: 'Switch to dark theme',
    close: 'Close',
    anotherQuestion: 'Another question',
    reset: 'Reset',
    clear: 'Clear',
  },
  notFound: {
    title: 'Page not found',
    text: 'This address doesn’t exist. Your little space is one tap away.',
    back: 'Back home',
  },
  install: {
    action: 'Install the app',
    title: 'Add LORE to your home screen',
    steps: [
      { title: 'Tap Share', note: 'In the browser bar or under •••' },
      { title: 'Add to Home Screen', note: 'Scroll down the list if you don’t see it' },
      { title: 'Tap Add', note: 'LORE will open like an app' },
    ],
    done: 'Got it',
  },
  landing: {
    description: 'Name how you feel. Play without goals.\nReflect without writing.',
    cta: 'How are you feeling?',
    free: 'Free. No account needed.',
    newTab: '(opens in a new tab)',
    signature: 'Made by ROMEZVZ',
    pause: 'Pause the animation',
    play: 'Play the animation',
  },
  home: {
    feel: 'How are you feeling?',
    play: 'Let your mind wander.',
    reflect: 'See things differently.',
  },
  feel: {
    title: 'How are you feeling?',
    subtitle: 'Choose whatever resonates right now.',
    allEmotions: 'All emotions',
    emotions: {
      happy: 'Happy',
      calm: 'Calm',
      neutral: 'Neutral',
      sad: 'Sad',
      anxious: 'Anxious',
      stressed: 'Stressed',
      overwhelmed: 'Overwhelmed',
      tired: 'Tired',
      angry: 'Angry',
    } satisfies Record<Emotion, string>,
  },
  play: {
    title: 'Let your mind wander.',
    subtitle: 'No goals, no timers. Just explore.',
    orbit: {
      card: 'Shift particles and paths.',
      hint: 'Touch or drag to shift the paths.',
      stage: 'Orbit: particles circling a centre that follow your pointer.',
      keys: 'With a keyboard, use the arrow keys to move the pull and Escape to let go.',
    },
    flow: {
      card: 'Draw lines that gently fade.',
      hint: 'Lines appear and gently fade away.',
      empty: 'Draw anywhere.',
      stage: 'Flow: a surface to draw lines that fade away.',
      keys: 'With a keyboard, the arrow keys draw and Enter starts a new line. Hold Shift to go faster.',
    },
    balance: {
      card: 'Move and overlap soft forms.',
      hint: 'Move, overlap, and rearrange freely.',
      stage: 'Balance: soft shapes to move and overlap.',
      keys: 'With a keyboard, Tab chooses a shape and the arrow keys move it. Hold Shift to go faster.',
      shape: 'Movable shape',
      shapes: [
        'Large soft circle',
        'Solid circle',
        'Rounded bar',
        'Ring',
        'Small circle',
        'Organic form',
      ],
    },
  },
  reflect: {
    category: 'Category',
    chooseCategory: 'Choose a category',
    categories: {
      today: 'Today',
      self: 'Self',
      perspective: 'Perspective',
      gratitude: 'Gratitude',
      curiosity: 'Curiosity',
    } satisfies Record<ReflectCategory, string>,
  },
};

export type Dictionary = typeof en;

const es: Dictionary = {
  names: NAMES,
  tagline: 'Un pequeño espacio para ti.',
  philosophy: 'Siente más. Haz menos.',
  titles: {
    home: 'LORE — Un pequeño espacio para ti.',
    feel: 'Feel — LORE',
    play: 'Play — LORE',
    orbit: 'Orbit — LORE',
    flow: 'Flow — LORE',
    balance: 'Balance — LORE',
    reflect: 'Reflect — LORE',
    notFound: 'Página no encontrada — LORE',
  },
  common: {
    skip: 'Saltar al contenido',
    home: 'Inicio',
    language: 'Idioma',
    toLight: 'Cambiar al tema claro',
    toDark: 'Cambiar al tema oscuro',
    close: 'Cerrar',
    anotherQuestion: 'Otra pregunta',
    reset: 'Reiniciar',
    clear: 'Borrar',
  },
  notFound: {
    title: 'Página no encontrada',
    text: 'Esta dirección no existe. Tu pequeño espacio está a un toque.',
    back: 'Volver al inicio',
  },
  install: {
    action: 'Instalar la app',
    title: 'Añade LORE a tu inicio',
    steps: [
      { title: 'Pulsa Compartir', note: 'En la barra del navegador o en •••' },
      { title: 'Añadir a pantalla de inicio', note: 'Baja por la lista si no aparece' },
      { title: 'Pulsa Añadir', note: 'LORE se abrirá como una app' },
    ],
    done: 'Entendido',
  },
  landing: {
    description: 'Ponle nombre a lo que sientes.\nJuega sin metas. Reflexiona sin escribir.',
    cta: '¿Cómo te sientes?',
    free: 'Gratis. Sin cuenta.',
    newTab: '(se abre en una pestaña nueva)',
    signature: 'Creado por ROMEZVZ',
    pause: 'Pausar la animación',
    play: 'Reproducir la animación',
  },
  home: {
    feel: '¿Cómo te sientes?',
    play: 'Deja que tu mente divague.',
    reflect: 'Mira las cosas de otra manera.',
  },
  feel: {
    title: '¿Cómo te sientes?',
    subtitle: 'Elige lo que más resuene contigo ahora.',
    allEmotions: 'Todas las emociones',
    emotions: {
      happy: 'Alegría',
      calm: 'Calma',
      neutral: 'Neutral',
      sad: 'Tristeza',
      anxious: 'Inquietud',
      stressed: 'Estrés',
      overwhelmed: 'Agobio',
      tired: 'Cansancio',
      angry: 'Enfado',
    },
  },
  play: {
    title: 'Deja que tu mente divague.',
    subtitle: 'Sin objetivos ni cronómetros. Solo explora.',
    orbit: {
      card: 'Mueve partículas y trayectorias.',
      hint: 'Toca o arrastra para mover las órbitas.',
      stage: 'Orbit: partículas que giran alrededor de un centro y siguen tu puntero.',
      keys: 'Con teclado, usa las flechas para mover la atracción y Esc para soltarla.',
    },
    flow: {
      card: 'Dibuja líneas que se desvanecen.',
      hint: 'Las líneas aparecen y se desvanecen poco a poco.',
      empty: 'Dibuja donde quieras.',
      stage: 'Flow: una superficie para dibujar líneas que se desvanecen.',
      keys: 'Con teclado, las flechas dibujan e Intro empieza una línea nueva. Mantén Mayús para ir más rápido.',
    },
    balance: {
      card: 'Mueve y superpone formas suaves.',
      hint: 'Mueve, superpone y reordena con libertad.',
      stage: 'Balance: formas suaves para mover y superponer.',
      keys: 'Con teclado, Tab elige una forma y las flechas la mueven. Mantén Mayús para ir más rápido.',
      shape: 'Forma movible',
      shapes: [
        'Círculo suave grande',
        'Círculo sólido',
        'Barra redondeada',
        'Anillo',
        'Círculo pequeño',
        'Forma orgánica',
      ],
    },
  },
  reflect: {
    category: 'Categoría',
    chooseCategory: 'Elige una categoría',
    categories: {
      today: 'Hoy',
      self: 'Tú',
      perspective: 'Perspectiva',
      gratitude: 'Gratitud',
      curiosity: 'Curiosidad',
    },
  },
};

const ca: Dictionary = {
  names: NAMES,
  tagline: 'Un petit espai per a tu.',
  philosophy: 'Sent més. Fes menys.',
  titles: {
    home: 'LORE — Un petit espai per a tu.',
    feel: 'Feel — LORE',
    play: 'Play — LORE',
    orbit: 'Orbit — LORE',
    flow: 'Flow — LORE',
    balance: 'Balance — LORE',
    reflect: 'Reflect — LORE',
    notFound: 'Pàgina no trobada — LORE',
  },
  common: {
    skip: 'Salta al contingut',
    home: 'Inici',
    language: 'Idioma',
    toLight: 'Canvia al tema clar',
    toDark: 'Canvia al tema fosc',
    close: 'Tanca',
    anotherQuestion: 'Una altra pregunta',
    reset: 'Reinicia',
    clear: 'Esborra',
  },
  notFound: {
    title: 'Pàgina no trobada',
    text: 'Aquesta adreça no existeix. El teu petit espai és a un toc.',
    back: 'Torna a l’inici',
  },
  install: {
    action: 'Instal·la l’app',
    title: 'Afegeix LORE a l’inici',
    steps: [
      { title: 'Toca Compartir', note: 'A la barra del navegador o a •••' },
      { title: 'Afegir a la pantalla d’inici', note: 'Baixa per la llista si no hi surt' },
      { title: 'Toca Afegir', note: 'LORE s’obrirà com una app' },
    ],
    done: 'Entesos',
  },
  landing: {
    description: 'Posa nom al que sents. Juga sense metes. Reflexiona sense escriure.',
    cta: 'Com et sents?',
    free: 'Gratis. Sense compte.',
    newTab: '(s’obre en una pestanya nova)',
    signature: 'Creat per ROMEZVZ',
    pause: 'Posa en pausa l’animació',
    play: 'Reprodueix l’animació',
  },
  home: {
    feel: 'Com et sents?',
    play: 'Deixa que la ment divagui.',
    reflect: 'Mira les coses d’una altra manera.',
  },
  feel: {
    title: 'Com et sents?',
    subtitle: 'Tria el que més ressoni amb tu ara.',
    allEmotions: 'Totes les emocions',
    emotions: {
      happy: 'Alegria',
      calm: 'Calma',
      neutral: 'Neutral',
      sad: 'Tristesa',
      anxious: 'Inquietud',
      stressed: 'Estrès',
      overwhelmed: 'Aclaparament',
      tired: 'Cansament',
      angry: 'Enuig',
    },
  },
  play: {
    title: 'Deixa que la ment divagui.',
    subtitle: 'Sense objectius ni cronòmetres. Només explora.',
    orbit: {
      card: 'Mou partícules i trajectòries.',
      hint: 'Toca o arrossega per moure les òrbites.',
      stage: 'Orbit: partícules que giren al voltant d’un centre i segueixen el teu punter.',
      keys: 'Amb teclat, fes servir les fletxes per moure l’atracció i Esc per deixar-la anar.',
    },
    flow: {
      card: 'Dibuixa línies que s’esvaeixen.',
      hint: 'Les línies apareixen i s’esvaeixen a poc a poc.',
      empty: 'Dibuixa on vulguis.',
      stage: 'Flow: una superfície per dibuixar línies que s’esvaeixen.',
      keys: 'Amb teclat, les fletxes dibuixen i Retorn comença una línia nova. Mantén Majúscules per anar més de pressa.',
    },
    balance: {
      card: 'Mou i superposa formes suaus.',
      hint: 'Mou, superposa i reordena lliurement.',
      stage: 'Balance: formes suaus per moure i superposar.',
      keys: 'Amb teclat, Tab tria una forma i les fletxes la mouen. Mantén Majúscules per anar més de pressa.',
      shape: 'Forma mòbil',
      shapes: [
        'Cercle suau gran',
        'Cercle sòlid',
        'Barra arrodonida',
        'Anell',
        'Cercle petit',
        'Forma orgànica',
      ],
    },
  },
  reflect: {
    category: 'Categoria',
    chooseCategory: 'Tria una categoria',
    categories: {
      today: 'Avui',
      self: 'Tu',
      perspective: 'Perspectiva',
      gratitude: 'Gratitud',
      curiosity: 'Curiositat',
    },
  },
};

export const DICTIONARIES: Record<Lang, Dictionary> = { en, es, ca };
