import { Emotion } from './emotions';

/**
 * Interface copy in Spanish (default), English and Catalan. Voice from the Stitch design system:
 * quiet, warm, unhurried, sentence case, never clinical. Questions live in
 * feel-questions.ts and the guided journey in journey.ts.
 */

export const LANGS = ['es', 'en', 'ca'] as const;
export type Lang = (typeof LANGS)[number];

export const LANG_NAMES: Record<Lang, string> = { en: 'English', es: 'Español', ca: 'Català' };

/** The languages as the compact selector takes them. */
export const LANG_OPTIONS = LANGS.map((value) => ({ value, label: LANG_NAMES[value] }));

const en = {
  tagline: 'A little space for yourself.',
  titles: {
    home: 'LORE — A little space for yourself.',
    notFound: 'Page not found — LORE',
  },
  common: {
    skip: 'Skip to content',
    home: 'Home',
    language: 'Language',
    toLight: 'Switch to light theme',
    toDark: 'Switch to dark theme',
    close: 'Close',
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
    description: 'Look back at your day, let go of what weighs\nand keep what matters.',
    cta: 'How are you feeling?',
    free: 'Free. No account needed.',
    newTab: '(opens in a new tab)',
    signature: 'Made by ROMEZVZ',
  },
  feel: {
    title: 'How are you feeling?',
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
};

export type Dictionary = typeof en;

const es: Dictionary = {
  tagline: 'Un pequeño espacio para ti.',
  titles: {
    home: 'LORE — Un pequeño espacio para ti.',
    notFound: 'Página no encontrada — LORE',
  },
  common: {
    skip: 'Saltar al contenido',
    home: 'Inicio',
    language: 'Idioma',
    toLight: 'Cambiar al tema claro',
    toDark: 'Cambiar al tema oscuro',
    close: 'Cerrar',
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
    description: 'Repasa tu día, suelta lo que pesa\ny quédate con lo que importa.',
    cta: '¿Cómo te sientes?',
    free: 'Gratis. Sin cuenta.',
    newTab: '(se abre en una pestaña nueva)',
    signature: 'Creado por ROMEZVZ',
  },
  feel: {
    title: '¿Cómo te sientes?',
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
};

const ca: Dictionary = {
  tagline: 'Un petit espai per a tu.',
  titles: {
    home: 'LORE — Un petit espai per a tu.',
    notFound: 'Pàgina no trobada — LORE',
  },
  common: {
    skip: 'Salta al contingut',
    home: 'Inici',
    language: 'Idioma',
    toLight: 'Canvia al tema clar',
    toDark: 'Canvia al tema fosc',
    close: 'Tanca',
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
    description: 'Repassa el teu dia, deixa anar el que pesa\ni queda’t amb el que importa.',
    cta: 'Com et sents?',
    free: 'Gratis. Sense compte.',
    newTab: '(s’obre en una pestanya nova)',
    signature: 'Creat per ROMEZVZ',
  },
  feel: {
    title: 'Com et sents?',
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
};

export const DICTIONARIES: Record<Lang, Dictionary> = { en, es, ca };
