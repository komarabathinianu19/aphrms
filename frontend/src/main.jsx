
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './layout3d.css';
// @ts-ignore — TypeScript component used inside JS file
import { Layout3DViewer } from './components/Layout3DViewer';

// ─── Google Sheets Integration ────────────────────────────────────────────────
// IMPORTANT: Uses GET + URLSearchParams — the ONLY method that works reliably
// with Google Apps Script when called from a browser (no-cors mode silently
// drops the body of POST+JSON requests, so we send everything as query params).
const GOOGLE_SHEETS_URL = 'https://script.google.com/macros/s/AKfycbxs-UE4Gb_7KFkWqFJZH6tMKQSWmdnoy9sYSpZamHvrxFBvGaU27iD254HPGmgdLQjLBg/exec';

async function submitToSheets(data) {
  if (!GOOGLE_SHEETS_URL || GOOGLE_SHEETS_URL.startsWith('YOUR_')) return;
  try {
    const payload = {
      ...data,
      timestamp: new Date().toISOString(),
      source: 'AurovProjects Website',
    };
    // Build query string — GET works without preflight, no body needed
    const qs = new URLSearchParams(payload).toString();
    await fetch(`${GOOGLE_SHEETS_URL}?${qs}`, {
      method: 'GET',
      mode: 'no-cors',
    });
  } catch (err) {
    console.warn('Sheet submit failed:', err);
  }
}
// ──────────────────────────────────────────────────────────────────────────────

// WhatsApp phone number (without + or spaces)
const WA_PHONE = '918897855535';

// ─── Social Media SVG Icons ────────────────────────────────────────────────────
const IconFacebook = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.988H7.898V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"/>
  </svg>
);
const IconInstagram = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 1.366.062 2.633.334 3.608 1.308.975.975 1.246 2.242 1.308 3.608.058 1.266.07 1.646.07 4.85s-.012 3.584-.07 4.85c-.062 1.366-.334 2.633-1.308 3.608-.975.975-2.242 1.246-3.608 1.308-1.266.058-1.646.07-4.85.07s-3.584-.012-4.85-.07c-1.366-.062-2.633-.334-3.608-1.308-.975-.975-1.246-2.242-1.308-3.608C2.175 15.584 2.163 15.204 2.163 12s.012-3.584.07-4.85c.062-1.366.334-2.633 1.308-3.608C4.516 2.497 5.783 2.226 7.149 2.163 8.415 2.105 8.795 2.163 12 2.163zm0-2.163C8.741 0 8.332.014 7.052.072 5.197.157 3.355.673 2.014 2.014.673 3.355.157 5.197.072 7.052.014 8.332 0 8.741 0 12c0 3.259.014 3.668.072 4.948.085 1.855.601 3.697 1.942 5.038 1.341 1.341 3.183 1.857 5.038 1.942C8.332 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 1.855-.085 3.697-.601 5.038-1.942 1.341-1.341 1.857-3.183 1.942-5.038.058-1.28.072-1.689.072-4.948 0-3.259-.014-3.668-.072-4.948-.085-1.855-.601-3.697-1.942-5.038C20.645.673 18.803.157 16.948.072 15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zm0 10.162a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/>
  </svg>
);
const IconWhatsApp = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/>
  </svg>
);
const IconYouTube = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);
const IconLinkedIn = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.65 1.65 0 1 0-.02-3.3 1.65 1.65 0 0 0 .02 3.3M7.85 18.5V9.93H5.06v8.57h2.79z"/>
  </svg>
);
// ──────────────────────────────────────────────────────────────────────────────
import logo from './assets/aurov-logo-transparent.png';
import celebrityGate from './assets/celebrity/gated-entry.png';
import celebrityAerial from './assets/celebrity/community-aerial.png';
import celebrityGarden from './assets/celebrity/garden-retreat.png';
import celebrityGated from './assets/celebrity/gated-community.png';
import celebrityResidential from './assets/celebrity/residential-development.png';
import celebrityPavilion from './assets/celebrity/garden-pavilion.png';
import celebrityBoulevard from './assets/celebrity/boulevard.png';
import celebrityPool from './assets/celebrity/poolside.png';
import roadsBoulevardPhoto from './assets/features/roads-boulevard.png';
import plotsDevelopmentPhoto from './assets/features/plots-development.png';
import naturalFarmlandPhoto from './assets/features/natural-farmland.jpeg';
import clubhousePoolUpdated from './assets/features/clubhouse-pool-updated.jpg';
import dripIrrigationUpdated from './assets/features/drip-irrigation-updated.jpg';
import electricityInfrastructureUpdated from './assets/features/electricity-infrastructure-updated.jpg';
import waterSupplyUpdated from './assets/features/water-supply-updated.jpg';
import landscapingAvenueUpdated from './assets/features/landscaping-avenue-updated.jpg';
import documentationSupportUpdated from './assets/features/documentation-support-updated.jpg';
import celebrityValleyGatedEntrance from './assets/features/celebrity-valley-gated-entrance.jpg';
import mdAshokReddy from './assets/leadership/md-ashok-reddy.jpg';
import heroVideo from './assets/homepage/hero-video.mp4';
import heroVideoMobile from './assets/homepage/hero-video-mobile.mp4';
import heroPoster from './assets/homepage/hero-poster.webp';
import jArt1 from './assets/journey/step-01.webp';
import jArt2 from './assets/journey/step-02.webp';
import jArt3 from './assets/journey/step-03.webp';
import jArt4 from './assets/journey/step-04.webp';
import jArt5 from './assets/journey/step-05.webp';
import jArt6 from './assets/journey/step-06.webp';
import jArt7 from './assets/journey/step-07.webp';
import jArt8 from './assets/journey/step-08.webp';
import jIcon1 from './assets/journey/icons/step-01.png';
import jIcon2 from './assets/journey/icons/step-02.png';
import jIcon3 from './assets/journey/icons/step-03.png';
import jIcon4 from './assets/journey/icons/step-04.png';
import jIcon5 from './assets/journey/icons/step-05.png';
import jIcon6 from './assets/journey/icons/step-06.png';
import jIcon7 from './assets/journey/icons/step-07.png';
import jIcon8 from './assets/journey/icons/step-08.png';
import jLogoAurov from './assets/journey/logo-aurov.png';
import jLogoCeleb from './assets/journey/logo-celebrity.png';
// const gallery = [
//   { src: celebrityAerial, title: 'The Celebrity Valley — aerial concept', tag: 'AERIAL OVERVIEW' },
//   { src: celebrityGated, title: 'Green community park and road', tag: 'COMMUNITY LIFESTYLE' },
//   { src: celebrityPool, title: 'Waterfront landscape concept', tag: 'WATER & GREEN SPACE' },
//   { src: celebrityGarden, title: 'Orchard plots and farm pathways', tag: 'FARMLAND & IRRIGATION' },
//   { src: celebrityBoulevard, title: 'Open countryside and access road', tag: 'NATURAL LANDSCAPE' },
//   { src: celebrityResidential, title: 'Family planting in the farmland', tag: 'FARM-LIVING CONCEPT' },
//   { src: celebrityPavilion, title: 'Model home and family lawn', tag: 'MODEL HOME CONCEPT' },
// ];

const gallery = [
  {
    src: celebrityAerial,
    title: 'The Celebrity Valley — aerial concept',
    alt: 'Aerial view concept of The Celebrity Valley farmland plots near Mominpet, Vikarabad',
    tag: 'AERIAL OVERVIEW'
  },
  {
    src: celebrityGated,
    title: 'Green community park and road',
    alt: 'Green community park with landscaped roads and open spaces in a planned farmland development',
    tag: 'COMMUNITY LIFESTYLE'
  },
  {
    src: celebrityPool,
    title: 'Waterfront landscape concept',
    alt: 'Waterfront landscape concept with green surroundings and recreational open spaces',
    tag: 'WATER & GREEN SPACE'
  },
  {
    src: celebrityGarden,
    title: 'Orchard plots and farm pathways',
    alt: 'Green orchard farmland plots with plantation areas and walking pathways',
    tag: 'FARMLAND & IRRIGATION'
  },
  {
    src: celebrityBoulevard,
    title: 'Open countryside and access road',
    alt: 'Open countryside landscape with greenery and an access road near farmland plots',
    tag: 'NATURAL LANDSCAPE'
  },
  {
    src: celebrityResidential,
    title: 'Family planting in the farmland',
    alt: 'Family planting young trees in green farmland as part of a farm living lifestyle concept',
    tag: 'FARM-LIVING CONCEPT'
  },
  {
    src: celebrityPavilion,
    title: 'Model home and family lawn',
    alt: 'Model farmhouse concept with landscaped garden and spacious green family lawn',
    tag: 'MODEL HOME CONCEPT'
  },
];


// Section 4 — Project Features image mapping. These image assets are the latest
// feature-specific visuals supplied for this section; other homepage imagery is untouched.
const webFeatureImages = {
  clubhouse: clubhousePoolUpdated,             // clubhouse + swimming pool
  dripIrrigation: dripIrrigationUpdated,       // drip lines and saplings
  roads: roadsBoulevardPhoto,                  // existing 60 / 30 ft roads visual
  electricity: electricityInfrastructureUpdated, // electricity infrastructure
  waterTank: waterSupplyUpdated,               // water tank and distribution
  gatedEntrance: celebrityValleyGatedEntrance, // The Celebrity Valley entrance
  documentation: documentationSupportUpdated, // documentation support
  avenuePlantation: landscapingAvenueUpdated,  // avenue plantation / landscaping
};

// const features = [
//   { icon: '🏡', title: 'Clubhouse', text: '3-acre clubhouse with Gym, Swimming Pool, Open Auditorium and Indoor / Outdoor Games.', image: webFeatureImages.clubhouse, detail: 'A dedicated 3-acre clubhouse concept for recreation and community activities, including the facilities listed in the project information.', imageCaption: 'Reference visual: clubhouse with swimming pool and landscaped leisure area.' },
//   { icon: '💧', title: 'Drip Irrigation', text: 'Planned drip irrigation support for a greener farm-living environment.', image: webFeatureImages.dripIrrigation, detail: 'Drip irrigation is listed as a project feature in the project information, supporting efficient watering across the green environment. The reference visual shows drip lines running alongside planted rows.', imageCaption: 'Reference visual: drip irrigation lines serving planted farm rows.' },
//   { icon: '🛣️', title: '60 / 30 ft Roads', text: '60 ft and 30 ft internal roads across the planned layout.', image: webFeatureImages.roads, detail: 'The layout plan identifies 60 ft wide roads and 30 ft roads. The exact road configuration should be verified against the applicable final layout.', imageCaption: 'Reference visual: plotted development showing 60 ft and 30 ft road widths.' },
//   { icon: '⚡', title: 'Electricity', text: 'Electricity provision planned for the project environment.', image: webFeatureImages.electricity, detail: 'Electricity provision is included among the stated project features in the project information. The reference visual shows a developed plotted layout with a distribution transformer, utility pole, electrical lines and street lighting.', imageCaption: 'Reference visual: transformer, distribution lines and street lighting in a plotted development.' },
//   { icon: '🚰', title: 'Water Supply', text: 'Water availability planned for the project.', image: webFeatureImages.waterTank, detail: 'Water availability is listed as a project feature. The reference visual shows an elevated water tank and visible water-distribution infrastructure. Availability and connection details for The Celebrity Valley should be confirmed with the project team before purchase.', imageCaption: 'Reference visual: elevated water tank and water-distribution infrastructure.' },
//   { icon: '📐', title: 'Individual Plots', text: 'Individual plot demarcation for easier identification and planning.', image: plotsDevelopmentPhoto, detail: 'Individual plot demarcation is listed as a project feature, helping identify plot boundaries within the planned layout.' },
//   { icon: '🗺️', title: 'Clear & Planned Layout', text: 'A structured layout designed around roads, plots and open green areas.', image: '/media/Celebrity-Valley-Layout-Plan.png', detail: 'The project information describes a clear and planned layout. Use the approved/final layout for exact plot and road information.' },
//   { icon: '🌿', title: 'Green / Farm Environment', text: 'A green setting intended for weekend farm living and long-term land ownership.', image: naturalFarmlandPhoto, detail: 'The project concept focuses on a green environment and weekend farm living rather than making guaranteed investment-return claims.' },
//   { icon: '🌳', title: 'Avenue Plantation', text: 'Avenue plantation integrated into the planned community environment.', image: webFeatureImages.avenuePlantation, detail: 'Avenue plantation is listed among the stated project features, supporting the intended green character of the community.' },
//   { icon: '🚪', title: 'Gated Entrance', text: 'A defined gated entrance for the planned community.', image: webFeatureImages.gatedEntrance, detail: 'A gated entrance is listed as a project feature in the project information. The reference visual shows a landscaped plotted development entrance with a controlled-access gate and security point.', imageCaption: 'Reference visual: landscaped plotted-development entrance with gate and security point.' },
//   { icon: '🌱', title: 'Landscaping', text: 'Landscaping elements planned to enhance the overall project environment.', image: webFeatureImages.avenuePlantation, detail: 'Landscaping is included in the project feature list and is intended to complement the green/farm-living concept.' },
//   { icon: '📄', title: 'Documentation Support', text: 'Support around project documentation and purchase-related records.', image: webFeatureImages.documentation, detail: 'Documentation support is listed as a project feature. The reference visual illustrates property-registration paperwork and common documentation themes. Always independently verify title, survey numbers, approvals, permissions and registration details for The Celebrity Valley.', imageCaption: 'Reference visual: property-registration/documentation example.' },
// ];

const features = [
  {
    icon: '🏡',
    title: 'Clubhouse',
    text: '3-acre clubhouse with Gym, Swimming Pool, Open Auditorium and Indoor / Outdoor Games.',
    image: webFeatureImages.clubhouse,
    alt: 'Premium clubhouse and swimming pool reference visual for The Celebrity Valley farmland project near Vikarabad',
    detail: 'A dedicated 3-acre clubhouse concept for recreation and community activities, including the facilities listed in the project information.',
    imageCaption: 'Reference visual: clubhouse with swimming pool and landscaped leisure area.'
  },
  {
    icon: '💧',
    title: 'Drip Irrigation',
    text: 'Planned drip irrigation support for a greener farm-living environment.',
    image: webFeatureImages.dripIrrigation,
    alt: 'Drip irrigation system watering young plants in green agricultural farmland',
    detail: 'Drip irrigation is listed as a project feature in the project information, supporting efficient watering across the green environment. The reference visual shows drip lines running alongside planted rows.',
    imageCaption: 'Reference visual: drip irrigation lines serving planted farm rows.'
  },
  {
    icon: '🛣️',
    title: '60 / 30 ft Roads',
    text: '60 ft and 30 ft internal roads across the planned layout.',
    image: webFeatureImages.roads,
    alt: 'Wide internal roads in a planned farmland plot development',
    detail: 'The layout plan identifies 60 ft wide roads and 30 ft roads. The exact road configuration should be verified against the applicable final layout.',
    imageCaption: 'Reference visual: plotted development showing 60 ft and 30 ft road widths.'
  },
  {
    icon: '⚡',
    title: 'Electricity',
    text: 'Electricity provision planned for the project environment.',
    image: webFeatureImages.electricity,
    alt: 'Electricity transformer, power lines and street lighting in a plotted development',
    detail: 'Electricity provision is included among the stated project features in the project information. The reference visual shows a developed plotted layout with a distribution transformer, utility pole, electrical lines and street lighting.',
    imageCaption: 'Reference visual: transformer, distribution lines and street lighting in a plotted development.'
  },
  {
    icon: '🚰',
    title: 'Water Supply',
    text: 'Water availability planned for the project.',
    image: webFeatureImages.waterTank,
    alt: 'Elevated water storage tank and water supply infrastructure for farmland plots',
    detail: 'Water availability is listed as a project feature. The reference visual shows an elevated water tank and visible water-distribution infrastructure. Availability and connection details for The Celebrity Valley should be confirmed with the project team before purchase.',
    imageCaption: 'Reference visual: elevated water tank and water-distribution infrastructure.'
  },
  {
    icon: '📐',
    title: 'Individual Plots',
    text: 'Individual plot demarcation for easier identification and planning.',
    image: plotsDevelopmentPhoto,
    alt: 'Individual farmland plots with clearly marked plot boundaries',
    detail: 'Individual plot demarcation is listed as a project feature, helping identify plot boundaries within the planned layout.'
  },
  {
    icon: '🗺️',
    title: 'Clear & Planned Layout',
    text: 'A structured layout designed around roads, plots and open green areas.',
    image: '/media/Celebrity-Valley-Layout-Plan.png',
    alt: 'The Celebrity Valley farmland project layout plan showing plots and internal roads near Mominpet',
    detail: 'The project information describes a clear and planned layout. Use the approved/final layout for exact plot and road information.'
  },
  {
    icon: '🌿',
    title: 'Green / Farm Environment',
    text: 'A green setting intended for weekend farm living and long-term land ownership.',
    image: naturalFarmlandPhoto,
    alt: 'Natural green agricultural farmland and peaceful countryside landscape',
    detail: 'The project concept focuses on a green environment and weekend farm living rather than making guaranteed investment-return claims.'
  },
  {
    icon: '🌳',
    title: 'Avenue Plantation',
    text: 'Avenue plantation integrated into the planned community environment.',
    image: webFeatureImages.avenuePlantation,
    alt: 'Tree-lined avenue plantation and landscaped roads in a green community',
    detail: 'Avenue plantation is listed among the stated project features, supporting the intended green character of the community.'
  },
  {
    icon: '🚪',
    title: 'Gated Entrance',
    text: 'A defined gated entrance for the planned community.',
    image: webFeatureImages.gatedEntrance,
    alt: 'Landscaped gated entrance concept for The Celebrity Valley farmland community',
    detail: 'A gated entrance is listed as a project feature in the project information. The reference visual shows a landscaped plotted development entrance with a controlled-access gate and security point.',
    imageCaption: 'Reference visual: landscaped plotted-development entrance with gate and security point.'
  },
  {
    icon: '🌱',
    title: 'Landscaping',
    text: 'Landscaping elements planned to enhance the overall project environment.',
    image: webFeatureImages.avenuePlantation,
    alt: 'Green landscaping with trees and planted avenues in a planned community',
    detail: 'Landscaping is included in the project feature list and is intended to complement the green/farm-living concept.'
  },
  {
    icon: '📄',
    title: 'Documentation Support',
    text: 'Support around project documentation and purchase-related records.',
    image: webFeatureImages.documentation,
    alt: 'Property registration paperwork and land ownership documentation reference image',
    detail: 'Documentation support is listed as a project feature. The reference visual illustrates property-registration paperwork and common documentation themes. Always independently verify title, survey numbers, approvals, permissions and registration details for The Celebrity Valley.',
    imageCaption: 'Reference visual: property-registration/documentation example.'
  },
];


const legal = [
  'Title / ownership details',
  'Survey numbers',
  'Land extent',
  'Land classification',
  'Encumbrance status',
  'Layout approval, if applicable',
  'Conversion status, if applicable',
  'Registration details',
  'Applicable permissions / NOCs',
];

const legalFlow = [
  { icon:'📜', title:'Title & Ownership', text:'Check the title / ownership details for the land and confirm the records for The Celebrity Valley before moving ahead.', image:'/media/Celebrity-Valley-Layout-Plan.png', caption:'The Celebrity Valley layout reference — verify the actual title, ownership and supporting documents independently.' },
  { icon:'🔎', title:'Survey & Land Records', text:'Match survey numbers, subdivisions and the stated land extent with the applicable Telangana land records and project documentation.', image:celebrityAerial, caption:'Project landscape reference — exact survey numbers and land records should be checked against the project documents.' },
  { icon:'🌾', title:'Classification & Conversion', text:'Verify the applicable land classification and, where required, the conversion status using the relevant revenue records.', image:celebrityGarden, caption:'Green/farm environment reference — confirm the applicable land classification and conversion records.' },
  { icon:'🛡️', title:'EC, Approvals & NOCs', text:'Review the applicable encumbrance status, layout approval and permissions / NOCs relevant to the project before commitment.', image:celebrityGate, caption:'The Celebrity Valley entrance reference — confirm current EC, approvals and applicable permissions/NOCs.' },
  { icon:'🗺️', title:'Layout & Registration', text:'Use the approved / final layout for exact plot information and confirm the registration process and documentation before purchase.', image:'/media/Celebrity-Valley-Layout-Plan.png', caption:'Celebrity Valley layout plan — use the final approved layout and registration records for exact details.' },
];


const destinations = {
  'Telangana Mobility Valley': { coords: null, query: 'Telangana Mobility Valley, Yenkathala, Mominpet, Vikarabad, Telangana, India', note: 'Yenkathala mobility park', supplied: '5 mins' },
  'Special Food Processing Zone': { coords: null, query: 'Special Food Processing Zone, Arkathala, Mominpet, Vikarabad, Telangana, India', note: 'Arkathala food-processing zone', supplied: '5 min drive' },
  'Mominpet': { coords: [17.51852, 77.89719], query: 'Mominpet, Vikarabad, Telangana, India', note: 'Town reference', supplied: '10 min' },
  'Vikarabad': { coords: [17.33810, 77.90441], query: 'Vikarabad, Telangana, India', note: 'Town centre', supplied: '30 min' },
  'Hyderabad': { coords: [17.38500, 78.48670], query: 'Hyderabad, Telangana, India', note: 'City reference', supplied: '60 min' },
  'Airport': { coords: [17.23132, 78.42986], query: 'Rajiv Gandhi International Airport, Hyderabad, Telangana, India', note: 'Hyderabad airport reference', supplied: '60 min' },
  'Sadashivpet': { coords: [17.62119, 77.95033], query: 'Sadashivpet, Telangana, India', note: 'Town centre', supplied: '30 min' },
  'Shankarpally': { coords: [17.45140, 78.13170], query: 'Shankarpally, Telangana, India', note: 'Town centre', supplied: '20 min' },
};

const originFallback = { coords: [17.492, 77.892], label: 'Ramnathgudpalle reference' };

const origin = {
  name: 'The Celebrity Valley · Ramnathgudpalle',
  coords: originFallback.coords,
};

function scrollToId(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function formatDuration(seconds) {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h} hr ${m ? `${m} min` : ''}`.trim();
}

function formatDistance(meters) {
  return `${(meters / 1000).toFixed(1)} km`;
}

function LiveMap() {
  const mapRef = useRef(null);
  const mapObj = useRef(null);
  const routeLayer = useRef(null);
  const destinationMarker = useRef(null);
  const siteMarker = useRef(null);
  const [routes, setRoutes] = useState({});
  const [selected, setSelected] = useState('Telangana Mobility Valley');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sitePoint, setSitePoint] = useState(originFallback.coords);

  useEffect(() => {
    if (!window.L || !mapRef.current || mapObj.current) return;
    const L = window.L;
    const map = L.map(mapRef.current, { zoomControl: true, scrollWheelZoom: true }).setView([17.48, 78.00], 9);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    mapObj.current = map;

    siteMarker.current = L.circleMarker(originFallback.coords, {
      radius: 10, color: '#001844', weight: 4, fillColor: '#78df27', fillOpacity: 1,
    }).addTo(map).bindPopup('<b>The Celebrity Valley</b><br/>Ramnathgudpalle · Mominpet');

    fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=' + encodeURIComponent('Ramnathgudpalle, Mominpet, Vikarabad, Telangana, India'), { headers: { 'Accept-Language': 'en' } })
      .then(r => r.json())
      .then(items => {
        if (items?.[0]?.lat && items?.[0]?.lon) {
          const point = [Number(items[0].lat), Number(items[0].lon)];
          setSitePoint(point);
          siteMarker.current?.setLatLng(point);
          calculateSelectedRoute(point, selected);
        } else calculateSelectedRoute(originFallback.coords, selected);
      })
      .catch(() => calculateSelectedRoute(originFallback.coords, selected));

    setTimeout(() => map.invalidateSize(), 350);
    return () => { map.remove(); mapObj.current = null; };
  }, []);

  async function resolveDestination(target) {
    if (target.coords) return target.coords;
    const q = encodeURIComponent(target.query);
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${q}`, { headers: { 'Accept-Language': 'en' } });
    if (!res.ok) throw new Error('Destination lookup unavailable');
    const items = await res.json();
    if (!items?.[0]?.lat || !items?.[0]?.lon) throw new Error('Destination not found');
    return [Number(items[0].lat), Number(items[0].lon)];
  }

  async function getRoute(name, target, start = sitePoint) {
    const targetPoint = await resolveDestination(target);
    const url = `https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${targetPoint[1]},${targetPoint[0]}?overview=full&geometries=geojson&steps=false`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Routing service unavailable');
    const data = await res.json();
    if (data.code !== 'Ok' || !data.routes?.length) throw new Error(`No route for ${name}`);
    return { ...data.routes[0], targetPoint };
  }

  async function calculateSelectedRoute(start = sitePoint, destinationName = selected) {
    if (!mapObj.current) return;
    setLoading(true);
    setError('');
    try {
      const route = await getRoute(destinationName, destinations[destinationName], start);
      setRoutes(prev => ({ ...prev, [destinationName]: route }));
      const L = window.L;

      if (routeLayer.current) {
        routeLayer.current.forEach(layer => layer.remove());
        routeLayer.current = null;
      }
      if (destinationMarker.current) {
        destinationMarker.current.remove();
        destinationMarker.current = null;
      }

      const outline = L.geoJSON(route.geometry, {
        style: { color: '#001844', weight: 13, opacity: .98, lineCap: 'round', lineJoin: 'round' },
      }).addTo(mapObj.current);
      const inner = L.geoJSON(route.geometry, {
        style: { color: '#79df2a', weight: 6, opacity: 1, lineCap: 'round', lineJoin: 'round' },
      }).addTo(mapObj.current);
      routeLayer.current = [outline, inner];

      destinationMarker.current = L.circleMarker(route.targetPoint, {
        radius: 10, color: '#001844', weight: 4, fillColor: '#79df2a', fillOpacity: 1,
      }).addTo(mapObj.current).bindPopup(`<b>${destinationName}</b><br/>${destinations[destinationName].supplied} · ${formatDistance(route.distance)}`).openPopup();

      const bounds = outline.getBounds().pad(.12);
      mapObj.current.fitBounds(bounds, { maxZoom: 12 });
    } catch {
      setError('Live routing is temporarily unavailable. Try the selected destination again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!mapObj.current) return;
    calculateSelectedRoute(sitePoint, selected);
  }, [selected]);

  const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent('Ramnathgudpalle, Mominpet, Vikarabad, Telangana, India')}&destination=${encodeURIComponent(destinations[selected].query)}&travelmode=driving`;
  const selectedRoute = routes[selected];

  return (
    <div className="map-panel">
      <div className="map-toolbar">
        <div>
          <span className="toolbar-label">LIVE ROAD ROUTES</span>
          <strong>One selected destination · one highlighted route</strong>
          <small>Select a place below or from the dropdown. Only that road route is drawn on the map.</small>
        </div>
        <div className="route-controls">
          <select value={selected} onChange={(e) => setSelected(e.target.value)}>
            {Object.keys(destinations).map(name => <option key={name}>{name}</option>)}
          </select>
          <button className="route-button" onClick={() => calculateSelectedRoute()} disabled={loading}>
            {loading ? 'Calculating…' : 'Show selected route'}
          </button>
        </div>
      </div>

      <div className="map-wrap">
        <div ref={mapRef} className="leaflet-map" />
        <div className="map-badge"><span className="live-dot" /> Showing: {selected}</div>
        <div className="map-legend"><span className="legend-line" /> Selected road route <span className="legend-dot" /> Destination</div>
      </div>

      <div className="selected-route-summary">
        <div><span>SELECTED DESTINATION</span><strong>{selected}</strong></div>
        <div><span>ROAD DISTANCE</span><strong>{selectedRoute ? formatDistance(selectedRoute.distance) : '—'}</strong></div>
        <div><span>CONNECTIVITY TIME</span><strong>{destinations[selected]?.supplied || '—'}</strong></div>
        <div><span>PROJECT ORIGIN</span><strong>Ramnathgudpalle</strong></div>
      </div>

      <div className="route-table">
        {Object.entries(destinations).map(([name, data]) => {
          const r = routes[name];
          return (
            <button key={name} className={`route-row ${selected === name ? 'active' : ''}`} onClick={() => setSelected(name)}>
              <span className="route-index">{String(Object.keys(destinations).indexOf(name) + 1).padStart(2, '0')}</span>
              <span className="route-place"><b>{name}</b><small>Click to show only this route on the map</small></span>
              <span className="route-value"><small>DISTANCE</small><strong>{selected === name && r ? formatDistance(r.distance) : 'Select'}</strong></span>
              <span className="route-value"><small>CONNECTIVITY TIME</small><strong>{data.supplied}</strong></span>
              <span className="route-reference"><small>REFERENCE</small><b>{data.supplied}</b></span>
            </button>
          );
        })}
      </div>

      <div className="map-footer">
        <span>{error || 'The map route shows road connectivity, while the displayed travel time is the stated project connectivity time.'}</span>
        <a href={mapsUrl} target="_blank" rel="noreferrer">Open selected route in Google Maps ↗</a>
      </div>
    </div>
  );
}

function EmiCalculator() {
  // Standalone, client-side EMI estimate. Values update immediately as the user edits them.
  const [price, setPrice] = useState(600000);
  const [down, setDown] = useState(100000);
  const [rate, setRate] = useState(8.5);
  const [years, setYears] = useState(5);

  const safePrice = Math.min(3000000, Math.max(0, Number(price) || 0));
  const safeDown = Math.min(safePrice, Math.max(0, Number(down) || 0));
  const safeRate = Math.min(36, Math.max(0, Number(rate) || 0));
  const safeYears = Math.min(30, Math.max(1, Number(years) || 1));

  const result = useMemo(() => {
    const principal = Math.max(0, safePrice - safeDown);
    const months = safeYears * 12;
    const monthlyRate = safeRate / 1200;
    const emi = principal === 0 ? 0 : monthlyRate === 0
      ? principal / months
      : principal * monthlyRate * Math.pow(1 + monthlyRate, months) /
        (Math.pow(1 + monthlyRate, months) - 1);
    const total = emi * months;
    return { principal, emi, interest: Math.max(0, total - principal), total, months };
  }, [safePrice, safeDown, safeRate, safeYears]);

  const money = (n) => `₹${Math.round(Number.isFinite(n) ? n : 0).toLocaleString('en-IN')}`;
  const updatePrice = (value) => {
    const next = Math.min(3000000, Math.max(0, Number(value) || 0));
    setPrice(next);
    setDown((current) => Math.min(Number(current) || 0, next));
  };
  const updateDown = (value) => setDown(Math.min(safePrice, Math.max(0, Number(value) || 0)));
  const updateRate = (value) => setRate(Math.min(36, Math.max(0, Number(value) || 0)));
  const updateYears = (value) => setYears(Math.min(30, Math.max(1, Number(value) || 1)));

  return (
    <section id="emi" className="emi-section">
      <div className="section-kicker">07 / EMI PLANNER</div>
      <div className="emi-heading">
        <div>
          <h2>Plot EMI calculator<br /><span>plan your payment.</span></h2>
        </div>
        <p>Adjust the plot price, down payment, interest rate and tenure to calculate an estimated monthly EMI instantly. This is an illustration only; actual loan eligibility, fees, rate and approval depend on your lender.</p>
      </div>

      <div className="emi-grid">
        <div className="emi-input-card">
          <label htmlFor="emi-price-range">Total plot price <output>{money(safePrice)}</output></label>
          <input id="emi-price-range" aria-label="Total plot price slider" type="range" min="0" max="3000000" step="10000" value={safePrice} onChange={(e) => updatePrice(e.target.value)} />
          <input className="number-input" aria-label="Total plot price in rupees" type="number" min="0" max="3000000" step="10000" value={price} onChange={(e) => updatePrice(e.target.value)} />

          <label htmlFor="emi-down-range" style={{ marginTop: 22 }}>Down payment <output>{money(safeDown)}</output></label>
          <input id="emi-down-range" aria-label="Down payment slider" type="range" min="0" max={Math.max(0, safePrice)} step="5000" value={safeDown} onChange={(e) => updateDown(e.target.value)} />
          <input className="number-input" aria-label="Down payment in rupees" type="number" min="0" max={safePrice} step="5000" value={down} onChange={(e) => updateDown(e.target.value)} />

          <div className="emi-small-grid">
            <div><label htmlFor="emi-rate">Annual interest (%)</label><input id="emi-rate" className="number-input" type="number" min="0" max="36" step="0.1" value={rate} onChange={(e) => updateRate(e.target.value)} /></div>
            <div><label htmlFor="emi-years">Tenure (years)</label><input id="emi-years" className="number-input" type="number" min="1" max="30" step="1" value={years} onChange={(e) => updateYears(e.target.value)} /></div>
          </div>
          <p className="emi-helper-note">Loan amount = plot price − down payment. Interest is calculated monthly using the standard reducing-balance EMI formula.</p>
        </div>

        <div className="emi-result-card" aria-live="polite" aria-atomic="true">
          <div className="emi-orb" />
          <span className="result-label">ESTIMATED MONTHLY EMI</span>
          <strong>{money(result.emi)}</strong>
          <div className="result-breakdown">
            <div><span>Loan amount</span><b>{money(result.principal)}</b></div>
            <div><span>Total interest</span><b>{money(result.interest)}</b></div>
            <div><span>Total repayment</span><b>{money(result.total)}</b></div>
            <div><span>Number of monthly payments</span><b>{result.months}</b></div>
          </div>
          <button className="primary" onClick={() => scrollToId('contact')}>Discuss actual terms <span>↗</span></button>
        </div>
      </div>
    </section>
  );
}

// ─── WhatsApp Chat Bot Widget ─────────────────────────────────────────────────
const WA_ICON = (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.554 4.118 1.528 5.845L0 24l6.335-1.507A11.933 11.933 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818c-1.943 0-3.754-.525-5.304-1.437l-.38-.225-3.762.895.939-3.666-.247-.392A9.81 9.81 0 012.182 12C2.182 6.573 6.573 2.182 12 2.182c5.428 0 9.818 4.391 9.818 9.818 0 5.428-4.39 9.818-9.818 9.818z"/>
  </svg>
);

function WhatsAppWidget({ chatOpen = false }) {
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [waLink, setWaLink] = useState('');
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  // Allow external callers (e.g. footer buttons) to open this widget via a custom event
  useEffect(() => {
    const handler = () => { setOpen(true); setSubmitted(false); };
    window.addEventListener('openWaWidget', handler);
    return () => window.removeEventListener('openWaWidget', handler);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const name    = fd.get('wa_name')?.trim() || '';
    const mobile  = fd.get('wa_mobile')?.trim() || '';
    const email   = fd.get('wa_email')?.trim() || '';
    const interest = fd.get('wa_interest') || 'General enquiry';
    const message  = fd.get('wa_message')?.trim() || '';

    // Build WhatsApp pre-filled message
    const waMsg = `Hi Aurov Projects! 👋\nName: ${name}\nPhone: ${mobile}${email ? `\nEmail: ${email}` : ''}\nInterest: ${interest}${message ? `\nMessage: ${message}` : ''}\n\nPlease share details about The Celebrity Valley.`;
    const link = `https://wa.me/${WA_PHONE}?text=${encodeURIComponent(waMsg)}`;
    setWaLink(link);

    // Save to Google Sheets
    setSaving(true);
    await submitToSheets({
      type: 'WhatsApp Enquiry',
      name,
      mobile,
      email,
      interest,
      message,
    });
    setSaving(false);
    setSubmitted(true);
  };

  return (
    <div className={`wa-widget ${chatOpen ? 'wa-widget--chat-open' : ''}`}>
      {open && (
        <div className="wa-panel" role="dialog" aria-modal="true" aria-label="WhatsApp enquiry form">
          <div className="wa-header">
            <div className="wa-header-icon">{WA_ICON}</div>
            <div className="wa-header-info">
              <strong>Aurov Projects</strong>
              <small>🟢 Typically replies in minutes</small>
            </div>
            <button className="wa-header-close" onClick={() => { setOpen(false); setSubmitted(false); }} aria-label="Close WhatsApp chat">×</button>
          </div>

          {!submitted ? (
            <>
              <div className="wa-bubble-intro">
                👋 Hi there! I'm the Aurov Projects team.<br />
                Fill in your details below and we'll chat on WhatsApp about <strong>The Celebrity Valley</strong> — pricing, plots, site visits and more!
                <span className="wa-bubble-time">{timeStr}</span>
              </div>
              <form className="wa-form" onSubmit={handleSubmit}>
                <div>
                  <label htmlFor="wa_name">Full Name *</label>
                  <input id="wa_name" name="wa_name" required placeholder="Your name" />
                </div>
                <div>
                  <label htmlFor="wa_mobile">Mobile Number *</label>
                  <input id="wa_mobile" name="wa_mobile" required type="tel" inputMode="numeric" pattern="[0-9 +()-]{10,15}" placeholder="+91 XXXXX XXXXX" />
                </div>
                <div>
                  <label htmlFor="wa_email">Email (optional)</label>
                  <input id="wa_email" name="wa_email" type="email" placeholder="you@example.com" />
                </div>
                <div>
                  <label htmlFor="wa_interest">I'm interested in</label>
                  <select id="wa_interest" name="wa_interest">
                    <option>Plot pricing &amp; availability</option>
                    <option>Book a site visit</option>
                    <option>Download brochure</option>
                    <option>Book a plot</option>
                    <option>Project details</option>
                    <option>General enquiry</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="wa_message">Message (optional)</label>
                  <textarea id="wa_message" name="wa_message" placeholder="Any specific questions or plot preferences…" />
                </div>
                <button type="submit" className="wa-submit" disabled={saving}>
                  {WA_ICON}
                  {saving ? 'Saving…' : 'Continue on WhatsApp'}
                </button>
              </form>
              <p className="wa-sheet-note">Your details are saved for our records. We'll never spam you.</p>
            </>
          ) : (
            <div className="wa-success">
              <div className="wa-success-icon">✅</div>
              <h4>Details saved!</h4>
              <p>Tap below to open WhatsApp and start chatting with the Aurov Projects team.</p>
              <a href={waLink} target="_blank" rel="noreferrer" onClick={() => { setOpen(false); setTimeout(() => setSubmitted(false), 600); }}>
                {WA_ICON} Open WhatsApp Chat ↗
              </a>
              <p style={{ fontSize: '10px', color: '#a0abb8', marginTop: 4 }}>Your enquiry has been saved to our records.</p>
            </div>
          )}
        </div>
      )}

      <button
        className="wa-launcher"
        type="button"
        onClick={() => { setOpen(v => !v); if (!open) setSubmitted(false); }}
        aria-label={open ? 'Close WhatsApp chat' : 'Chat on WhatsApp'}
        title="Chat with us on WhatsApp"
      >
        {WA_ICON}
        {!open && <span className="wa-pulse" aria-hidden="true" />}
      </button>
    </div>
  );
}
// ──────────────────────────────────────────────────────────────────────────────

/* ── Inline line-icons (used in the header navigation and the R1 Zone section) ── */
const ICON_PATHS = {
  home: <><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v9.5h13V10" /><path d="M10 19.5v-5h4v5" /></>,
  about: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5" /><circle cx="12" cy="7.8" r=".7" fill="currentColor" /></>,
  cube: <><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z" /><path d="M4 7.5 12 12l8-4.5M12 12v9" /></>,
  gallery: <><rect x="3" y="4.5" width="18" height="15" rx="2.5" /><circle cx="8.5" cy="9.5" r="1.6" /><path d="m21 16-5-5-8 8.5" /></>,
  pin: <><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  sparkle: <><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /><path d="M18.5 16.5v4M16.5 18.5h4" /></>,
  trend: <><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></>,
  shield: <><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8 7.5 9.5 4.3-1.5 7.5-4.9 7.5-9.5V6z" /><path d="m8.8 12 2.4 2.4 4.2-4.6" /></>,
  road: <path d="M8 3 4 21M16 3l4 18M12 4v3M12 10.5v3M12 17v3" />,
  briefcase: <><rect x="3" y="7.5" width="18" height="12.5" rx="2.5" /><path d="M9 7.5V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M3 13h18" /></>,
  bolt: <path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z" />,
  flask: <><path d="M9.5 3h5M10.5 3v6.2L5 19a1.6 1.6 0 0 0 1.4 2.5h11.2A1.6 1.6 0 0 0 19 19l-5.5-9.8V3" /><path d="M7.5 15h9" /></>,
  coins: <><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" /></>,
  building: <><rect x="5" y="3.5" width="14" height="17" rx="1.5" /><path d="M9 8h2M13 8h2M9 12h2M13 12h2M10.5 20.5v-4h3v4" /></>,
  users: <><circle cx="9" cy="8.5" r="3.2" /><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /><path d="M16 5.6a3.2 3.2 0 0 1 0 5.8M18 14.8c2 .7 3.5 2.4 3.5 5.2" /></>,
  leaf: <><path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15" /><path d="M5 19 13 11" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /></>,
  file: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  user: <><circle cx="12" cy="8" r="3.6" /><path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" /></>,
  checkc: <><circle cx="12" cy="12" r="9" /><path d="m8 12.4 2.8 2.8L16 9.6" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
};
function Ico({ name, size = 18 }) {
  return (
    <svg className="ico" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {ICON_PATHS[name]}
    </svg>
  );
}

/* ── Home page: R1 Zone advantage + Telangana Mobility Valley future growth ── */
const R1_BENEFITS = [
  { icon: 'leaf', title: 'A true farmland setting', text: <>A green, open farm-plot community made for <mark className="r1-hl">weekend farm living</mark> and long-term land ownership, away from the city rush.</> },
  { icon: 'home', title: 'Room for a farmhouse or home', text: <>Each plot is <mark className="r1-hl">242 sq. yards (2 gunta net)</mark>, with space to plan a farmhouse or home, as per applicable norms and approvals.</> },
  { icon: 'users', title: 'Amenities you can enjoy', text: <>A <mark className="r1-hl">3-acre clubhouse</mark> with gym, swimming pool, open auditorium, park and indoor / outdoor games, plus a gated entrance and landscaped avenues.</> },
  { icon: 'road', title: 'Farm-ready infrastructure', text: <><mark className="r1-hl">Drip irrigation, water supply and electricity</mark> are planned, along with 60 ft and 30 ft internal roads across the layout.</> },
  { icon: 'pin', title: 'Close to growth, well connected', text: <>Yenkathala mobility park and the Arkathala food-processing zone are about <mark className="r1-hl">5 minutes</mark> away, Mominpet about 10 minutes and Hyderabad about 60 minutes.</> },
  { icon: 'coins', title: 'Accessible entry, clear process', text: <>Starting at <mark className="r1-hl">₹11,99,999</mark> with a ₹1,00,000 booking amount, individual plot demarcation and documentation support.</> },
];
const PROJECT_STATS = [
  { value: '242 sq. yd.', label: 'Individual farm plots (2 gunta net)' },
  { value: '3-acre', label: 'Clubhouse with gym, pool, auditorium, park and games' },
  { value: '60 / 30 ft', label: 'Internal roads across the planned layout' },
  { value: '₹11,99,999', label: 'Starting price, with ₹1,00,000 booking amount' },
];
const MV_STATS = [
  { value: '₹50,000 Cr', label: 'Investment target of the Telangana Mobility Valley (state announcement, 2023)' },
  { value: '4 lakh+', label: 'Jobs targeted over five years across the Mobility Valley clusters' },
  { value: '₹250 Cr', label: 'ATS-TÜV Rheinland MoU for shared testing facilities at Yenkathala' },
  { value: '10,000', label: 'Jobs expected from the ₹44.3 Cr Mobility Valley Park at Yenkathala (2025)' },
];
const GROWTH_CHAIN = [
  { icon: 'flask', title: 'Yenkathala innovation hub', text: 'EV powertrain, battery and vehicle testing, validation and R&D, right in Mominpet mandal.' },
  { icon: 'briefcase', title: 'Jobs &amp; suppliers arrive', text: 'Engineers, technicians, vendors and service businesses settle near the cluster.' },
  { icon: 'users', title: 'Demand for green land grows', text: 'Employees and families look for farmhouses, weekend farms and second homes with good access.' },
  { icon: 'trend', title: 'Well-connected farmland gains interest', text: 'Scarce, green, well-connected land near a growing cluster is positioned to draw the most interest.' },
];
function R1ZoneSection({ onBook }) {
  return (
    <section id="why-r1" className="r1s">
      <div className="r1s-glow r1s-glow-a" /><div className="r1s-glow r1s-glow-b" />
      <div className="r1s-head">
        <div className="section-kicker"><Ico name="sparkle" size={14} /> 08 / WHY CHOOSE THE CELEBRITY VALLEY</div>
        <h2>A <span>farmland community</span> with farmhouses &amp; amenities,<br />beside the <span>Telangana Mobility Valley.</span></h2>
        <p>The Celebrity Valley is a planned <mark className="r1-hl">farmland community</mark> at Ramnathgudpalle near Mominpet: green open plots for weekend farm living, room for a farmhouse or home, and clubhouse-led amenities, close to Yenkathala where the state is building India’s first mobility-focused cluster. Here is why this place is worth choosing.</p>
      </div>


      <div className="r1s-block-title"><span><Ico name="layers" size={16} /> PART 1</span><h3>Why choose <em>The Celebrity Valley</em></h3></div>
      <div className="r1s-grid">
        {R1_BENEFITS.map((b) => (
          <article className="r1s-card" key={b.title}>
            <span className="r1s-card-icon"><Ico name={b.icon} size={24} /></span>
            <h4 dangerouslySetInnerHTML={{ __html: b.title }} />
            <p>{b.text}</p>
          </article>
        ))}
      </div>

      <div className="r1s-stats">
        {PROJECT_STATS.map((p) => (<div className="r1s-stat" key={p.value}><strong>{p.value}</strong><small>{p.label}</small></div>))}
      </div>

      <div className="r1s-block-title"><span><Ico name="bolt" size={16} /> PART 2</span><h3>Why the <em>Telangana Mobility Valley</em> matters</h3></div>
      <div className="r1s-mv">
        <div className="r1s-mv-copy">
          <p>Telangana announced the <mark className="r1-hl">Telangana Mobility Valley</mark> in 2023 as India’s first new mobility-focused cluster. <mark className="r1-hl">Yenkathala in Mominpet mandal, Vikarabad district</mark> is its innovation and testing hub — with shared validation labs, connected-vehicle proving grounds and EV R&amp;D.</p>
          <p>Large employment clusters draw people and demand to the land around them. For buyers, that can mean growing interest in <mark className="r1-hl">farmland, weekend farms and second homes</mark> within easy reach of the cluster.</p>
          <div className="r1s-mv-actions">
            <button type="button" className="r1s-btn" onClick={() => onBook && onBook('Book a site visit')}>Book a site visit <Ico name="arrow" size={16} /></button>
            <button type="button" className="r1s-btn r1s-btn-ghost" onClick={() => scrollToId('map')}><Ico name="pin" size={16} /> See connectivity</button>
          </div>
        </div>
        <div className="r1s-mv-points">
          <h4>What Yenkathala is set to bring</h4>
          <ul>
            <li><span><Ico name="flask" size={18} /></span><div><b>Testing &amp; validation labs</b><p>Shared facilities for EV powertrain, battery and vehicle testing, backed by a ₹250 Cr ATS-TÜV Rheinland MoU.</p></div></li>
            <li><span><Ico name="road" size={18} /></span><div><b>Connected-vehicle proving grounds</b><p>Test tracks and R&amp;D space for the next generation of mobility technology, close to the project.</p></div></li>
            <li><span><Ico name="briefcase" size={18} /></span><div><b>Employment &amp; supplier base</b><p>Engineers, technicians and vendors are expected to look for homes and weekend getaways within easy reach of the cluster.</p></div></li>
          </ul>
        </div>
      </div>

      <div className="r1s-stats">
        {MV_STATS.map((s) => (<div className="r1s-stat" key={s.value}><strong>{s.value}</strong><small>{s.label}</small></div>))}
      </div>

      <div className="r1s-block-title"><span><Ico name="trend" size={16} /> PART 3</span><h3>How it can <em>build value</em> for plot owners</h3></div>
      <div className="r1s-chain">
        {GROWTH_CHAIN.map((c, i) => (
          <React.Fragment key={c.title}>
            <div className="r1s-step"><span className="r1s-step-no">{String(i + 1).padStart(2, '0')}</span><span className="r1s-step-icon"><Ico name={c.icon} size={26} /></span><h4 dangerouslySetInnerHTML={{ __html: c.title }} /><p>{c.text}</p></div>
            {i < GROWTH_CHAIN.length - 1 && <span className="r1s-chain-arrow" aria-hidden="true"><Ico name="arrow" size={22} /></span>}
          </React.Fragment>
        ))}
      </div>

      <div className="r1s-feature">
        <img src={celebrityAerial} alt="Aerial view of The Celebrity Valley community" loading="lazy" />
        <div className="r1s-feature-copy">
          <span className="section-kicker"><Ico name="leaf" size={14} /> THE CELEBRITY VALLEY</span>
          <h3>Your farmland, <span>with a home and a community around it.</span></h3>
          <p>Planned roads, landscaped avenues, a gated entrance and a 3-acre clubhouse, in a <mark className="r1-hl">green farm-living setting</mark> near a state-backed mobility cluster.</p>
        </div>
      </div>

      <p className="r1s-disclaimer"><Ico name="file" size={15} /> Mobility Valley figures are government and media-reported targets, and price appreciation is not guaranteed. The Celebrity Valley is a farmland project, so please confirm the land classification, permitted uses and construction norms for your plot, and verify title and approvals, before paying or signing.</p>
    </section>
  );
}

/* ── Section 09: buying journey (8 steps) ── */
const JOURNEY_STEPS = [
  { n: 1, title: 'Enquiry & Consultation', text: 'Share your interest and get complete project details, pricing and availability.', art: jArt1, tag: 'Step 1 · Start here',
    lead: 'Every journey starts with a conversation. Tell us what you are looking for and our team will walk you through the project.',
    points: ['Share your interest by call, WhatsApp or the enquiry form', 'Get complete project details, pricing and current plot availability', 'Ask about the site visit, payment steps and documents'],
    figure: { kind: 'art', chips: ['Project details', 'Pricing', 'Availability'] }, cta: 'call' },
  { n: 2, title: 'Site Visit', icon: 'pin', text: 'Visit the project site, explore the layout, amenities and surroundings.', art: jArt2, tag: 'Step 2 · See it yourself',
    lead: 'Seeing the land in person is the best way to judge it. Visit The Celebrity Valley and get a feel for the layout and the surroundings.',
    points: ['Walk the project site and the marked layout', 'See the amenities, internal roads and entrance', 'Understand the location around Ramnathgudpalle and Mominpet'],
    figure: { kind: 'photo', src: celebrityAerial, caption: 'The Celebrity Valley · community overview' }, cta: 'visit' },
  { n: 3, title: 'Plot Selection', icon: 'layers', text: 'Choose your preferred plot from the approved layout (121 Sq.Yds.).', art: jArt3, tag: 'Step 3 · Choose your plot',
    lead: 'Pick the plot that suits you from the project layout. Use the interactive 3D layout to compare locations before you decide.',
    points: ['Choose your preferred plot from the approved layout', 'Plot size reference: 121 Sq.Yds.', 'Confirm current availability with the Aurov team'],
    figure: { kind: 'photo', src: '/media/Celebrity-Valley-Layout-Plan.png', caption: 'The Celebrity Valley layout plan', contain: true }, cta: 'layout' },
  { n: 4, title: 'Booking', icon: 'user', text: 'Reserve your plot with a booking amount of ₹10,000.', art: jArt4, tag: 'Step 4 · Reserve',
    lead: 'Once you have chosen a plot, reserve it with the booking amount.',
    points: ['Booking amount: ₹10,000', 'Ask for a receipt for every payment you make', 'Confirm the booking terms with the team before paying'],
    figure: { kind: 'stat', value: '₹10,000', label: 'Booking amount' }, cta: 'book' },
  { n: 5, title: 'Agreement & Allotment', text: 'Execute the sale agreement and pay the allotment amount of ₹1,00,000.', art: jArt5, tag: 'Step 5 · Agreement',
    lead: 'Next the sale agreement is executed and the plot is allotted to you against the allotment amount.',
    points: ['Allotment amount: ₹1,00,000', 'Read the sale agreement carefully before signing', 'Keep signed copies and payment receipts safely'],
    figure: { kind: 'stat', value: '₹1,00,000', label: 'Allotment amount' }, cta: 'book' },
  { n: 6, title: 'Documentation & Verification', text: 'Land title, approvals & layout verification for complete peace of mind.', art: jArt6, tag: 'Step 6 · Peace of mind',
    lead: 'Before registration, verify the land and the paperwork. Check these items with the project documents and, if you wish, a property lawyer.',
    points: ['Title & ownership details', 'Survey numbers & land records', 'Land classification & conversion status', 'Encumbrance certificate, approvals & NOCs', 'Approved layout & registration documents'],
    pills: ['Sale Deed', 'Link Documents', 'Encumbrance Certificate', 'Approved Layout Plan', 'Property Tax Receipts', 'Mutation Records', 'NOCs (where applicable)'],
    figure: { kind: 'art' }, cta: 'call' },
  { n: 7, title: 'Registration', icon: 'checkc', text: 'Complete the registration process and obtain your sale deed.', art: jArt7, tag: 'Step 7 · Make it official',
    lead: 'The sale is registered and the sale deed is issued in your name.',
    points: ['Complete the registration process as applicable', 'Applicable stamp duty and registration charges apply', 'Collect your registered sale deed'],
    figure: { kind: 'art' }, cta: 'call' },
  { n: 8, title: 'Dream Home & Farmland', icon: 'home', text: 'Build your dream home or develop your farmland as per applicable norms and approvals.', art: jArt8, tag: 'Step 8 · Your home & farm',
    lead: 'With the plot yours, it is time to create what you have been imagining, whether that is a dream home, a farmhouse retreat or a green farmland of your own.',
    points: ['Plan your dream home or farmhouse with an architect', 'Develop your farmland with plantation, gardens or weekend farm living', 'Construct and develop as per applicable norms and approvals', 'Enjoy the green, gated setting of The Celebrity Valley'],
    pills: ['Dream Home', 'Farmhouse', 'Farmland', 'Weekend Farm Living'],
    figure: { kind: 'photo', src: celebrityResidential, caption: 'Dream home and farm-living setting at The Celebrity Valley' }, cta: 'visit' },
];

function JourneyPanel({ index, onGo, onBook }) {
  const s = JOURNEY_STEPS[index];
  const total = JOURNEY_STEPS.length;
  const f = s.figure;
  return (
    <aside className="jm jp" aria-live="polite" aria-label={`Step ${s.n}: ${s.title}`} key={index}>
      <div className={`jm-figure jm-figure-${f.kind}`}>
        {f.kind === 'photo' && <><img src={f.src} alt={f.caption} className={f.contain ? 'is-contain' : ''} /><small>{f.caption}</small></>}
        {f.kind === 'stat' && <><img className="jm-art" src={s.art} alt="" /><strong>{f.value}</strong><small>{f.label}</small></>}
        {f.kind === 'art' && <><img className="jm-art" src={s.art} alt="" />{f.chips && <div className="jm-chips">{f.chips.map((c) => <span key={c}>{c}</span>)}</div>}</>}
      </div>
      <div className="jm-body">
        <div className="jm-top"><span className="jm-num">{String(s.n).padStart(2, '0')}</span><span className="jm-tag">{s.tag} · {s.n} / {total}</span></div>
        <h3>{s.icon && <Ico name={s.icon} size={24} />}{s.title}</h3>
        <p className="jm-lead">{s.lead}</p>
        <ul className="jm-points">{s.points.map((p) => <li key={p}><span><Ico name="check" size={14} /></span>{p}</li>)}</ul>
        {s.pills && <div className="jm-pills">{s.pills.map((p) => <span key={p}>{p}</span>)}</div>}
        <div className="jm-actions">
          {s.cta === 'call' && <a className="r1s-btn" href="tel:+918977384773"><Ico name="phone" size={16} /> Call +91 89773 84773</a>}
          {s.cta === 'visit' && <button type="button" className="r1s-btn" onClick={() => onBook('Book a site visit')}><Ico name="pin" size={16} /> Book a site visit</button>}
          {s.cta === 'book' && <button type="button" className="r1s-btn" onClick={() => onBook('Book a plot')}><Ico name="arrow" size={16} /> Book your plot</button>}
          {s.cta === 'layout' && <button type="button" className="r1s-btn" onClick={() => scrollToId('layout')}><Ico name="cube" size={16} /> Open 3D layout</button>}
        </div>
        <div className="jm-nav">
          <button type="button" onClick={() => onGo((index - 1 + total) % total)}><span className="jm-flip"><Ico name="arrow" size={15} /></span> Previous</button>
          <button type="button" onClick={() => onGo((index + 1) % total)}>Next <Ico name="arrow" size={15} /></button>
        </div>
      </div>
    </aside>
  );
}

const JR_ARROWS = Array.from({ length: 8 }, (_, k) => {
  const th = ((22.5 + 45 * k) * Math.PI) / 180, rx = 540, ry = 400;
  return [(765 + rx * Math.sin(th)) / 15.36, (510 - ry * Math.cos(th)) / 10.24, (Math.atan2(ry * Math.sin(th), rx * Math.cos(th)) * 180) / Math.PI];
});
const JW_ICONS = [jIcon1, jIcon2, jIcon3, jIcon4, jIcon5, jIcon6, jIcon7, jIcon8];
function JourneySection({ onBook }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  const [step, setStep] = useState(-1);       // -1 idle · 0-7 blinking step · 8 all complete
  const [open, setOpen] = useState(null);
  const panelRef = useRef(null);
  const pick = (i) => { setOpen(i); if (typeof window !== 'undefined' && window.innerWidth <= 980 && panelRef.current) setTimeout(() => panelRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); };
  const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const total = JOURNEY_STEPS.length;

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => { if (inView) setStep(reduced ? total : 0); else setStep(-1); }, [inView]);
  useEffect(() => {
    if (!inView || open !== null || reduced || step < 0) return;
    const t = setTimeout(() => setStep((s) => (s >= total ? 0 : s + 1)), step === total ? 3200 : 1600);
    return () => clearTimeout(t);
  }, [inView, open, step, reduced]);

  const frac = step < 0 ? 0 : step >= total ? 1 : step / total;
  return (
    <section id="legal" ref={ref} className="jr">
      <div className="jr-head">
        <div className="section-kicker"><Ico name="sparkle" size={14} /> 09 / YOUR BUYING JOURNEY</div>
        <h2>From enquiry to <span>your dream home &amp; farm.</span></h2>
        <p>Eight clear steps with <mark className="r1-hl">The Celebrity Valley</mark>. Click any step to see what happens, the amounts involved and what to keep ready.</p>
      </div>
      <div className="jw-layout">
      <div className={`jw-stage ${step >= 0 ? 'is-running' : ''}`}>
        <div className="jw-outer" aria-hidden="true" />
        <svg className="jw-ring" viewBox="0 0 1000 1000" aria-hidden="true">
          <defs>
            <linearGradient id="jwRing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7ccf3a" /><stop offset=".5" stopColor="#2f9e44" /><stop offset="1" stopColor="#64a440" /></linearGradient>
            <linearGradient id="jwLit" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f6d13a" /><stop offset=".5" stopColor="#9be22c" /><stop offset="1" stopColor="#14b8a6" /></linearGradient>
          </defs>
          <circle cx="500" cy="500" r="345" fill="none" stroke="url(#jwRing)" strokeWidth="5" opacity=".85" />
          <circle className="jw-flow" cx="500" cy="500" r="345" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="3" strokeDasharray="2 22" strokeLinecap="round" />
          <path className="jw-progress" d="M500 155 A345 345 0 1 1 500 845 A345 345 0 1 1 500 155" pathLength="100" fill="none" stroke="url(#jwLit)" strokeWidth="9" strokeLinecap="round" style={{ strokeDasharray: `${frac * 100} 100` }} />
        </svg>
        <span className="jw-dash" aria-hidden="true" />
        <div className={`jw-center ${step >= total ? 'is-complete' : ''}`} role="img" aria-label="Aurov Projects · The Celebrity Valley · Your Plot Ownership Journey in 8 simple steps">
          <img className="jw-logo-aurov" src={jLogoAurov} alt="Aurov Projects logo" />
          <img className="jw-logo-celeb" src={jLogoCeleb} alt="The Celebrity Valley logo" />
          <span className="jw-center-line" aria-hidden="true" />
          <b className="jw-center-title">Your Plot Ownership Journey</b>
          <span className="jw-center-pill">8 Simple Steps</span>
          <svg className="jw-hills" viewBox="0 0 200 50" aria-hidden="true">
            <path d="M0 48 C30 22 70 20 110 34 C140 44 170 30 200 24 L200 50 L0 50Z" fill="#7ccf3a" />
            <path d="M0 50 C40 34 90 36 130 44 C160 48 180 40 200 36 L200 50Z" fill="#2f9e44" />
            <g fill="#2f9e44"><circle cx="58" cy="19" r="5" /><rect x="57" y="22" width="2" height="8" /><circle cx="68" cy="23" r="4" /><rect x="67" y="26" width="2" height="7" /><circle cx="150" cy="12" r="4.5" /><rect x="149" y="15" width="2" height="8" /><circle cx="160" cy="15" r="3.6" /><rect x="159" y="18" width="2" height="7" /></g>
          </svg>
        </div>
        {JOURNEY_STEPS.map((st, i) => (
          <button type="button" key={st.n} className={`jw-node jw-n${st.n} ${step === i ? 'is-active' : ''} ${step > i ? 'is-done' : ''} ${open === i ? 'is-selected' : ''}`} onClick={() => pick(i)} aria-pressed={open === i} aria-label={`Step ${st.n}: ${st.title}. Open details`}>
            <span className="jw-badge">{String(st.n).padStart(2, '0')}</span>
            <img className="jw-icon" src={JW_ICONS[i]} alt="" loading="lazy" />
            <b className="jw-title">{st.title}</b>
          </button>
        ))}
      </div>
      <div className="jw-panel" ref={panelRef}><JourneyPanel index={open ?? 0} onGo={setOpen} onBook={onBook} /></div>
      </div>
      <p className="jr-hint"><Ico name="sparkle" size={14} /> Tap or click a step to read it on the right{open !== null && <button type="button" className="jr-replay" onClick={() => setOpen(null)}>▶ Replay animation</button>}</p>
      <p className="jr-note">Amounts and steps are as per current project information. Please confirm the latest details, documents and approvals with the Aurov Projects team before you pay or sign.</p>
    </section>
  );
}

function App() {

  const [scrolled, setScrolled] = useState(false);
  const [activeImage, setActiveImage] = useState(null);
  const [activeFeature, setActiveFeature] = useState(null);
  const [activeLegal, setActiveLegal] = useState(0);
  const [activeAbout, setActiveAbout] = useState(0);
  const [missionVisionOpen, setMissionVisionOpen] = useState(null);
  const [logoIntro, setLogoIntro] = useState(true);
  const heroVideoSrc = typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches ? heroVideoMobile : heroVideo;
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingIntent, setBookingIntent] = useState('Book a plot');
  const [projectDetailsOpen, setProjectDetailsOpen] = useState(false);
  const [bookingSubmitted, setBookingSubmitted] = useState(false);
  const [brochureOpen, setBrochureOpen] = useState(false);
  const [brochureSubmitted, setBrochureSubmitted] = useState(false);
  const [documentIntent, setDocumentIntent] = useState('brochure');
  const [projectPosterOpen, setProjectPosterOpen] = useState(false);
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [layout3dOpen, setLayout3dOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([{ role: 'assistant', text: 'Hello! I’m the Aurov Projects property guide. Ask me about The Celebrity Valley, pricing, location, documents, plot booking, site visits or the brochure.' }]);

  const openBooking = (intent = 'Book a plot') => {
    setBookingIntent(intent);
    setBookingSubmitted(false);
    setBookingOpen(true);
  };

  // Pre-filled plot number when booking is triggered from the 3D viewer
  const [plotPrefill, setPlotPrefill] = useState('');

  // Listen for BOOK NOW events fired from inside the 3D layout viewer
  useEffect(() => {
    const handler = (e) => {
      const { plotNumber } = e.detail || {};
      setPlotPrefill(plotNumber || '');
      openBooking('Book a plot');
    };
    window.addEventListener('open3dBooking', handler);
    return () => window.removeEventListener('open3dBooking', handler);
  }, []);

  const openLayoutFullscreen = () => {
    setLayout3dOpen(true);
    if (window.location.hash !== '#3d-layout') {
      window.history.pushState({ page: '3d-layout' }, '', '#3d-layout');
    }
  };

  const closeLayoutFullscreen = () => {
    setLayout3dOpen(false);
    if (window.location.hash === '#3d-layout') {
      window.history.back();
    }
  };

  // Sync layout3dOpen with browser URL navigation (#3d-layout)
  useEffect(() => {
    const handlePop = () => {
      if (window.location.hash === '#3d-layout') {
        setLayout3dOpen(true);
      } else {
        setLayout3dOpen(false);
      }
    };
    if (window.location.hash === '#3d-layout') {
      setLayout3dOpen(true);
    }
    window.addEventListener('popstate', handlePop);
    window.addEventListener('hashchange', handlePop);
    return () => {
      window.removeEventListener('popstate', handlePop);
      window.removeEventListener('hashchange', handlePop);
    };
  }, []);

  // Listen for fullscreen toggle from the 3D viewer topbar
  useEffect(() => {
    const toggleHandler = () => {
      if (layout3dOpen) {
        closeLayoutFullscreen();
      } else {
        openLayoutFullscreen();
      }
    };
    window.addEventListener('toggle3dFullscreen', toggleHandler);
    return () => window.removeEventListener('toggle3dFullscreen', toggleHandler);
  }, [layout3dOpen]);

  // Escape key exits fullscreen 3D view
  useEffect(() => {
    const escHandler = (e) => {
      if (e.key === 'Escape' && layout3dOpen) {
        closeLayoutFullscreen();
      }
    };
    window.addEventListener('keydown', escHandler);
    return () => window.removeEventListener('keydown', escHandler);
  }, [layout3dOpen]);

  // Lock body scroll while in fullscreen 3D mode
  useEffect(() => {
    if (layout3dOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    window.dispatchEvent(new CustomEvent('status3dFullscreen', { detail: { fullscreen: layout3dOpen } }));
    return () => { document.body.style.overflow = ''; };
  }, [layout3dOpen]);

  useEffect(() => {
    const introTimer = setTimeout(() => setLogoIntro(false), 2150);
    return () => { clearTimeout(introTimer); };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll('.site > section'));
    sections.forEach((section, index) => {
      section.classList.add('presentation-section');
      section.classList.add(index % 2 === 0 ? 'presentation-left' : 'presentation-right');
      if (index % 4 === 3) section.classList.add('presentation-rotate');
    });
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add('presentation-visible');
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -8% 0px' });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const sendChatMessage = (event) => {
    event?.preventDefault();
    const question = chatInput.trim();
    if (!question) return;
    const q = question.toLowerCase();
    let answer = "I can help with The Celebrity Valley project basics, listed pricing, location, documents and enquiry steps. For an exact plot status, approval number or legal conclusion, please confirm directly with Aurov Projects and the relevant authority.";
    if (/hello|hi\b|hey|good morning|good evening/.test(q)) answer = "Hello! Welcome to Aurov Projects. You can ask me about The Celebrity Valley, its stated price and plot size, location, site visits, brochure or document checks.";
    else if (/price|cost|rate|how much|₹|rupee|payment|booking amount|advance/.test(q)) answer = "The website lists The Celebrity Valley at ₹11,99,999 for 242 sq. yards, with a ₹1,00,000 booking amount in the project details. Additional charges may apply depending on plot orientation and road-facing details. Please confirm the latest availability, final price and written payment terms with the project team before paying.";
    else if (/size|sq.?yards|gunta|area|plot dimensions/.test(q)) answer = "The project information lists 242 sq. yards (described as 2 gunta net). Please verify the specific plot's net area, boundaries and survey details against the final approved layout and sale documents.";
    else if (/where|location|address|mominpet|ramnath|vikarabad|distance|airport|connectivity|how far/.test(q)) answer = "The Celebrity Valley is presented as being at Ramnathgudpalle near Mominpet, in Vikarabad District, Telangana. The website displays approximate travel times to nearby places; actual times vary with route and traffic. Please open the Connectivity section for the map and route information.";
    else if (/brochure|flyer|poster|pdf|download/.test(q)) answer = "You can request the brochure using the website's brochure button. Enter your name and mobile number to continue; the brochure PDF then opens. The project flyer/poster is available from the Celebrity Valley project details / View Flyer option.";
    else if (/site visit|visit|see the site|appointment/.test(q)) answer = "To arrange a site visit, select ‘Book a Site Visit’ on the website and submit your contact details and preferred date if shown. This is a demo enquiry form, so the visit is not confirmed until the Aurov Projects team contacts you.";
    else if (/book|booking|reserve|buy plot|purchase|availability|available plot/.test(q)) answer = "Use ‘Book a Plot’ or ‘View Project Details’ and complete the enquiry form first. The website form is currently a demo and does not confirm a reservation or check live plot availability. Ask the project team for current inventory, written terms and a receipt before making payment.";
    else if (/rera|hmda|dtcp|ghmc|approval|approved|permission|legal|legality|title/.test(q)) answer = "The Why Choose section and the verification checklist explain the project and the key checks at a general level. I cannot confirm that this particular property has a specific approval. Check the survey number and title chain, approved layout and applicable authority records independently; consider a qualified property lawyer before committing.";
    else if (/document|encumbrance|ec|sale deed|link document|noc|mutation|registration/.test(q)) answer = "Common checks include the original sale deed and link documents, Encumbrance Certificate, approved layout plan, seller identity, mutation/property-tax records, and NOCs where applicable. The exact list depends on the property. Have the documents and survey details reviewed by a qualified property lawyer.";
    else if (/emi|loan|finance|interest|monthly/.test(q)) answer = "Use the website's EMI Calculator to estimate a monthly payment by entering the loan amount, interest rate and tenure. The result is only an estimate; confirm eligibility, fees and actual terms with your lender.";
    else if (/contact|phone|call|whatsapp|email/.test(q)) answer = "You can contact Aurov Projects on +91 89773 84773 or +91 88978 55535. The website also provides a WhatsApp contact link in the footer.";
    else if (/risk|return|appreciation|profit|investment/.test(q)) answer = "Land values and returns are not guaranteed. Assess title, approvals, location, access, total charges, liquidity and your own risk tolerance. Do not rely on projected appreciation alone; obtain independent legal and financial advice.";
    setChatMessages(prev => [...prev, { role: 'user', text: question }, { role: 'assistant', text: answer }]);
    setChatInput('');
  };

  return (
    <div className="site">
      <div className="noise" />
      <nav className={`nav ${scrolled ? 'nav--scrolled' : ''} ${logoIntro ? 'nav--intro' : ''} nav--hero-fixed`}>
        <button className="brand" title="Aurov Projects · The Celebrity Valley" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><img src={logo} alt="Aurov Projects" /></button>
        <div className="navlinks">
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><Ico name="home" size={15} /><span>Home</span></button>
          <button onClick={() => scrollToId('about')}><Ico name="about" size={15} /><span>About</span></button>
          <button onClick={() => scrollToId('layout')}><Ico name="cube" size={15} /><span>3D Layout</span></button>
          <button onClick={() => scrollToId('gallery')}><Ico name="gallery" size={15} /><span>Gallery</span></button>
          <button onClick={() => scrollToId('map')}><Ico name="pin" size={15} /><span>Connectivity</span></button>
          <button onClick={() => scrollToId('why-r1')}><Ico name="trend" size={15} /><span>Why Us</span></button>
          <button onClick={() => scrollToId('features')}><Ico name="sparkle" size={15} /><span>Features</span></button>
          <button className="nav-cta" onClick={() => setProjectDetailsOpen(true)}>View Project ↗</button>
          <a className="employee-portal" href="/hrms/" aria-label="Employee login – AUROV HRMS" title="Employee login – AUROV HRMS">
            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="8" r="3.6" />
              <path d="M4.8 20v-1.2C4.8 15.8 8 14 12 14s7.2 1.8 7.2 4.8V20" />
            </svg>
          </a>
        </div>
      </nav>

      {logoIntro && <div className="logo-intro" aria-hidden="true"><div className="intro-orbit" /><img src={logo} alt="Aurov Projects" /><span>AUROV PROJECTS</span></div>}
      <header id="home" className="hero hv-hero">
        <div className="hv-frame">
          <video
            className="hv-video"
            src={heroVideoSrc}
            poster={heroPoster}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            disablePictureInPicture
            aria-label="The Celebrity Valley by Aurov Projects"
          />
          {/* Sits exactly over the AI watermark in the video's bottom-right area */}
          <button type="button" className="hv-explore" onClick={() => setProjectDetailsOpen(true)}>Explore project <span>↗</span></button>
        </div>
      </header>

      <section id="about" className="white-section about-aurov-section">
        <div className="section-kicker">01 / ABOUT AUROV PROJECTS</div>
        <div className="about-aurov-heading">
          <h2>What drives <span>Aurov Projects</span></h2>
          <p>Clarity, thoughtful planning and a greener approach — the principles behind The Celebrity Valley and the way we present every property decision.</p>
          
<a href="#gallery">
  Explore The Celebrity Valley Project Gallery →
</a>

        </div>
        <div className="about-md-full-section">
          <div className="about-md-full-main">
            <div className="about-md-full-copy">
              <span className="about-panel-kicker">AUROV PROJECTS / LEADERSHIP</span>
              <h3><span>Meet the Vision</span><span>Behind Aurov Projects</span></h3>
              <div className="about-md-full-name">
                <strong>Ashok Reddy P</strong>
                <small>Founder &amp; Managing Director</small>
              </div>
              <p className="about-md-full-intro">Building communities today for a brighter tomorrow.</p>
              <p className="about-md-full-body">With a focus on thoughtful planning, trusted partnerships and customer confidence, Ashok Reddy P guides Aurov Projects towards well-planned, greener communities and long-term value. His vision is to make every property decision clearer through responsible communication, purposeful development and a customer-first approach.</p>
              <div className="about-md-quote"><span>“</span><p>Creating lasting value through trust, thoughtful planning and a greener tomorrow.</p></div>
            </div>
            <div className="about-md-portrait-composition">
              <div className="about-md-full-photo">
                <img src={mdAshokReddy} alt="Ashok Reddy P, Founder and Managing Director of Aurov Projects" loading="lazy" />
                <div className="about-md-photo-label"><strong>Ashok Reddy P</strong><span>Founder &amp; Managing Director</span></div>
              </div>
              <aside className="about-md-vision-quote" aria-label="Leadership message">
                <span className="about-md-vision-quote-mark">“</span>
                <p>Thoughtful development, lasting value, trusted partnerships.</p>
                <i aria-hidden="true" />
              </aside>
            </div>
          </div>
          <div className="about-md-highlights about-md-value-cards">
            <article><span className="about-md-value-icon">✳</span><b>Sustainable Development</b><p>Creating greener, healthier communities.</p></article>
            <article><span className="about-md-value-icon">↗</span><b>Strategic Growth</b><p>Focused on thoughtful planning and long-term value.</p></article>
            <article><span className="about-md-value-icon">✓</span><b>Trust &amp; Integrity</b><p>Clear communication and customer-first values.</p></article>
          </div>
          <div className="about-md-purpose" aria-label="Aurov Projects mission and vision">
            <div className="about-md-purpose-tabs">
              <button type="button" className={`about-md-purpose-tab ${missionVisionOpen === 'mission' ? 'is-active' : ''}`} aria-expanded={missionVisionOpen === 'mission'} onClick={() => setMissionVisionOpen(missionVisionOpen === 'mission' ? null : 'mission')}>
                <span className="about-md-purpose-icon">◎</span><span><small>OUR PURPOSE</small><strong>Our Mission</strong></span><i>{missionVisionOpen === 'mission' ? '−' : '+'}</i>
              </button>
              <button type="button" className={`about-md-purpose-tab ${missionVisionOpen === 'vision' ? 'is-active' : ''}`} aria-expanded={missionVisionOpen === 'vision'} onClick={() => setMissionVisionOpen(missionVisionOpen === 'vision' ? null : 'vision')}>
                <span className="about-md-purpose-icon">◉</span><span><small>OUR FUTURE</small><strong>Our Vision</strong></span><i>{missionVisionOpen === 'vision' ? '−' : '+'}</i>
              </button>
            </div>
            {missionVisionOpen && <div className="about-md-purpose-description" role="region" aria-live="polite">
              <span className="about-md-purpose-description-mark">{missionVisionOpen === 'mission' ? 'M' : 'V'}</span>
              <div><h4>{missionVisionOpen === 'mission' ? 'Our Mission' : 'Our Vision'}</h4><p>{missionVisionOpen === 'mission' ? 'To develop thoughtfully planned, quality real estate communities with a focus on strategic locations, modern infrastructure, responsible practices and a customer-first approach—creating confidence and lasting value for the people we serve.' : 'To become a trusted real estate developer known for creating well-planned communities that enrich lives, respect the natural environment and contribute to a greener, more promising future.'}</p></div>
            </div>}
          </div>
        </div>
        <div className="stat-strip about-stat-strip">
          <div><span>PROJECT</span><b>The Celebrity Valley</b></div>
          <div><span>LOCATION</span><b>Ramnathgudpalle · Mominpet</b></div>
          <div><span>CONCEPT</span><b>Green Farm-Living Community</b></div>
        </div>
      </section>

      {/* ── Section: Interactive 3D Layout ── */}
      <section id="layout" className="map-section layout-section">
        <div className="section-kicker">02 / 3D PLOT LAYOUT</div>
        <div className="map-heading">
          <div><h2>Explore the<br /><span>full layout.</span></h2></div>
          <p>Open the interactive 3D layout to explore the full plan. Click any plot to see its details, status and price.</p>
        </div>
        <div className="layout-book-card-full">
          {/* Interactive 3D layout directly embedded on homepage */}
          <div className="layout3d-host">
            {!layout3dOpen ? (
              <Layout3DViewer />
            ) : (
              <div style={{ height: 600, background: '#001844', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ color: '#9cb0c5', fontSize: '13px' }}>Viewing 3D Layout in full screen…</span>
              </div>
            )}
          </div>

          <div className="layout-book-copy-full">
            <span className="section-kicker">THE CELEBRITY VALLEY</span>
            <h3>Layout &amp; plot booking</h3>
            <p>Explore the full interactive 3D layout above. Rotate, zoom, and click any plot to inspect its area, facing, status, and pricing. You can also view it in full screen for an immersive walkthrough.</p>
            <p className="layout-disclaimer-note">
              *Note: This 3D map is an artistic visual representation for reference only and is not 100% accurate. Dimensions, boundaries, and approvals should be verified against official sanctioned documents.
            </p>
            <div className="layout-book-actions">
              <button className="ghost ghost-light" type="button" onClick={openLayoutFullscreen}>View Full Screen ⛶</button>
              <button className="primary" type="button" onClick={() => openBooking('Book a plot')}>Enquire about this layout ↗</button>
            </div>
          </div>
        </div>

        {/* 360° aerial panorama — intro text sits outside the card; card holds only the video */}
        <div className="cv360-intro">
          <span className="cv360-kicker">360° AERIAL VIEW</span>
          <h3>Discover the Valley from the Skies</h3>
          <p>
            Take a virtual flight over The Celebrity Valley, a 108-acre farmland community in Mominpet, Vikarabad. Drag, spin and zoom this 360° aerial panorama to see the lush greenery, wide internal roads, landscaped spaces and the 3-acre clubhouse in their real surroundings, and get a true sense of the scale and location before you visit the site.
          </p>
        </div>
        <div className="cv360-block">
          <div className="cv360-head">
            <p className="cv360-line">Drag to look around and zoom in for a bird's-eye view of the entire community.</p>
            <a
              className="cv360-open"
              href="https://auromediahouse.com/360aerialpanoramas/thecelebrityvalley"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                const box = document.querySelector('.cv360-frame');
                const req = box && (box.requestFullscreen || box.webkitRequestFullscreen);
                if (req) {
                  e.preventDefault();
                  Promise.resolve(req.call(box)).catch(() => window.open(e.currentTarget.href, '_blank', 'noopener'));
                }
              }}
            >View Full Screen ⛶</a>
          </div>
          <div className="cv360-frame">
            <iframe
              src="https://auromediahouse.com/360aerialpanoramas/thecelebrityvalley"
              title="The Celebrity Valley 360° aerial panorama"
              loading="lazy"
              allow="fullscreen; accelerometer; gyroscope; xr-spatial-tracking"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </div>
      </section>

      <section id="gallery" className="gallery-section">
        <div className="section-kicker light">03 / PROJECT GALLERY</div>
        <div className="gallery-heading">
          <h2>The Celebrity Valley<br /><span>project gallery.</span></h2>
        </div>
        <div className="gallery-grid">
          {gallery.map((item, i) => (
            <button className={`gallery-card g${i+1}`} key={item.src} onClick={() => setActiveImage(item)}>
              <img src={item.src} alt={item.alt || item.title} loading="lazy" />
              <div className="gallery-overlay"><span>{item.tag}</span><strong>{item.title}</strong><i>↗</i></div>
            </button>
          ))}
        </div>
      </section>

      {/* ── Section 04A: Mominpet Growth Story (condensed from supplied investor report) ── */}
      <section id="mominpet-growth" className="mominpet-growth-section">
        <style>{`
          .mominpet-growth-section{background:#f7faf8;color:#10233f;padding:clamp(48px,6vw,88px) clamp(18px,5vw,7vw);overflow:visible}
          .mominpet-growth-section *{box-sizing:border-box;min-width:0}
          .mg-wrap{max-width:1240px;margin:0 auto}.mg-kicker{color:#64a440;font-weight:800;letter-spacing:.14em;font-size:13px;text-transform:uppercase}
          .mg-title{font-size:clamp(32px,4.4vw,54px);line-height:1.12;color:#001844;margin:12px 0 14px;font-weight:850;overflow-wrap:anywhere}
          .mg-lead{font-size:clamp(16px,1.3vw,19px);line-height:1.7;max-width:900px;color:#42536a;margin:0 0 28px}
          .mg-hero{display:grid;grid-template-columns:1.12fr .88fr;gap:26px;align-items:stretch;margin:26px 0 34px}
          .mg-hero img{width:100%;height:100%;min-height:260px;object-fit:cover;border-radius:22px;display:block}
          .mg-highlight{background:#001844;color:#fff;border-radius:22px;padding:26px;display:flex;flex-direction:column;justify-content:center}
          .mg-highlight h3{font-size:22px;margin:0 0 12px;color:#fff}.mg-highlight p{font-size:16px;line-height:1.65;color:#e7eef7;margin:0}
          .mg-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:24px 0 38px}
          .mg-stat{background:#fff;border:1px solid #dce8df;border-top:4px solid #64a440;border-radius:16px;padding:20px;box-shadow:0 8px 24px #0018440b}
          .mg-stat strong{display:block;color:#001844;font-size:clamp(25px,3vw,36px);line-height:1.1;margin-bottom:8px}.mg-stat span{font-size:14px;line-height:1.5;color:#526176}
          .mg-heading{font-size:clamp(24px,2.5vw,30px);font-family:inherit;font-weight:800;color:#001844;margin:0 0 12px;line-height:1.25}.mg-sub{font-size:17px;line-height:1.75;color:#43546a;margin:0 0 18px}
          .mg-regional{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin:20px 0 38px}
          .mg-card{background:#fff;border:1px solid #e0e9e2;border-radius:18px;padding:22px;box-shadow:0 8px 24px #00184408}
          .mg-card h4{font-size:19px;font-family:inherit;font-weight:800;color:#001844;margin:0 0 10px}.mg-card p,.mg-card li{font-size:16px;line-height:1.7;color:#4b5b70}
          .mg-flow{display:flex;flex-wrap:wrap;gap:9px;align-items:center;margin-top:16px}.mg-node{background:#eef6eb;border:1px solid #9bc47e;color:#001844;border-radius:12px;padding:11px 13px;font-size:14px;font-weight:750}.mg-arrow{color:#64a440;font-weight:900}
          .mg-columns{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin:24px 0 38px}.mg-chart{background:#fff;border:1px solid #e1e9e3;border-radius:18px;padding:22px}.mg-chart h4{margin:0 0 8px;color:#001844;font-size:19px;font-family:inherit;font-weight:800}.mg-chart small{display:block;color:#617086;line-height:1.6;font-size:14px;margin-bottom:16px}
          .mg-bar-row{display:grid;grid-template-columns:minmax(190px,1.35fr) minmax(90px,2fr) minmax(76px,.55fr);gap:12px;align-items:center;margin:16px 0;font-size:14px;line-height:1.4;color:#34465d}.mg-track{height:15px;background:#e9eff0;border-radius:20px;overflow:hidden}.mg-fill{height:100%;background:linear-gradient(90deg,#64a440,#001844);border-radius:20px}.mg-bar-row b{color:#001844;text-align:right;font-size:14px;white-space:nowrap}
          .mg-note{background:#edf5e9;border-left:4px solid #64a440;padding:14px 16px;border-radius:10px;color:#31465a;font-size:14px;line-height:1.6;margin:16px 0 28px}
          .mg-bottom{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-top:22px}.mg-list{padding-left:20px;margin:8px 0}.mg-list li{margin:7px 0}
          .mg-source{font-size:14px;line-height:1.75;color:#526176;margin-top:28px;border-top:1px solid #dbe5df;padding-top:18px;overflow-wrap:anywhere}.mg-source strong{color:#001844}.mg-source a{display:inline-block;margin:5px 8px 5px 0;font-weight:650}
          .mg-source a{color:#245c91;text-decoration:underline;overflow-wrap:anywhere}
          @media(max-width:900px){.mg-bar-row{grid-template-columns:minmax(160px,1.25fr) minmax(70px,1.5fr) 78px}}@media(max-width:760px){.mg-hero,.mg-regional,.mg-columns,.mg-bottom{grid-template-columns:1fr}.mg-stats{grid-template-columns:1fr}.mg-hero img{min-height:190px}.mg-bar-row{grid-template-columns:1fr 64px;gap:7px 10px}.mg-bar-row .mg-track{grid-column:1 / -1;grid-row:2}.mg-bar-row b{grid-column:2;grid-row:1}.mg-card,.mg-chart{padding:17px}}
        `}</style>
        <div className="mg-wrap">
          <div className="mg-kicker">04A / MOMINPET GROWTH STORY</div>
          <h2 className="mg-title">Mominpet: an emerging western Telangana growth location</h2>
          <p className="mg-lead">Mominpet, in Vikarabad district, is gaining attention because Yenkathala village has been identified as a location for Telangana Mobility Valley’s testing, validation and research ecosystem. This creates a credible industrial-development story to watch—while actual local benefits will depend on project delivery, operating companies, infrastructure and approvals.</p>
          <div className="mg-hero">
            <img src="/mominpet/mominpet-landscape.jpg" alt="Illustrative rural landscape, mobility campus and industrial development from the project report" loading="lazy" />
            <div className="mg-highlight"><h3>Why Mominpet matters</h3><p>The strongest evidence is the planned mobility testing and innovation cluster at Yenkathala. Over time, a functioning industrial park could support technical jobs, suppliers, logistics and everyday services. These are potential outcomes—not guaranteed employment, land appreciation or investment returns.</p></div>
          </div>
          <div className="mg-stats">
            <div className="mg-stat"><strong>862 acres</strong><span>Yenkathala park area reported at the April 2025 foundation event.</span></div>
            <div className="mg-stat"><strong>₹44.3 crore</strong><span>Investment figure reported for the local park at the foundation event.</span></div>
            <div className="mg-stat"><strong>~10,000</strong><span>Employment projection reported for the park; not jobs already created.</span></div>
          </div>
          <h3 className="mg-heading">Regional context: a wider western and south-western Hyderabad landscape</h3>
          <p className="mg-sub">The report discusses Kokapet, Mokila, Shankarpally, Yenkathala, Mominpet, Marpalli and Budhera as places within a broad regional development landscape. It does <b>not</b> establish that these places form one officially notified government growth corridor. The more accurate description is a connected regional growth landscape, with different locations playing different roles.</p>
          <div className="mg-regional">
            <div className="mg-card"><h4>How the region fits together</h4><ul className="mg-list"><li><b>Hyderabad:</b> established base for technology, research, services, logistics and manufacturing support.</li><li><b>Kokapet–Mokila–Shankarpally:</b> urban expansion and plotted-layout activity; check each site's master plan, zoning and registered transactions.</li><li><b>Yenkathala–Mominpet:</b> the clearest identified local industrial anchor in this report—the Mobility Valley testing and innovation cluster.</li><li><b>Marpalli–Budhera and wider Vikarabad:</b> rural, agricultural and semi-rural land uses remain important; parcel-level land-use status matters.</li></ul></div>
            <div className="mg-card"><h4>Mobility ecosystem connections</h4><p>Yenkathala is described as the testing and innovation node within a wider state mobility initiative. The report identifies complementary clusters in manufacturing and energy storage.</p><img src="/mominpet/mobility-ecosystem.png" alt="Schematic Telangana mobility ecosystem diagram from the project report" style={{width:'100%',height:'auto',borderRadius:12,display:'block',marginTop:10}} /><p style={{fontSize:13,marginBottom:0}}>Schematic relationship only—not a geographic map or travel route.</p></div>
          </div>
          <h3 className="mg-heading">Telangana Mobility Valley: the local industrial catalyst</h3>
          <p className="mg-sub">Invest Telangana identifies Yenkathala for shared mobility testing capabilities covering EV powertrains, batteries, ADAS, NVH, EMI/EMC and a connected and autonomous vehicle proving ground. If facilities are completed and companies begin operating, the cluster may create demand for engineering, maintenance, logistics, suppliers, accommodation, food and other services.</p>
          <div className="mg-note"><b>Keep the figures in context:</b> the state portal separately describes a 900-acre Telangana Mobility Valley initiative and a 123-acre testing track. The 862-acre figure is from 2025 foundation-event reporting for the Yenkathala park. These sources describe different scopes and dates, so they should not be read as a confirmed boundary revision.</div>
          <div className="mg-columns">
            <div className="mg-chart"><h4>Reported area figures</h4><small>Two source descriptions with different scopes; not a like-for-like boundary confirmation.</small><div className="mg-bar-row"><span>Yenkathala park</span><div className="mg-track"><div className="mg-fill" style={{width:'95.8%'}} /></div><b>862 ac</b></div><div className="mg-bar-row"><span>Mobility Valley</span><div className="mg-track"><div className="mg-fill" style={{width:'100%'}} /></div><b>900 ac</b></div></div>
            <div className="mg-chart"><h4>Employment figures</h4><small>Local park projection versus wider state initiative ambition; different scopes and dates, not jobs already created.</small><div className="mg-bar-row"><span>Yenkathala Mobility Valley Park (2025 reported projection)</span><div className="mg-track"><div className="mg-fill" style={{width:'2.5%'}} /></div><b>~10,000 jobs</b></div><div className="mg-bar-row"><span>Telangana Mobility Valley (2022–23 statewide target)</span><div className="mg-track"><div className="mg-fill" style={{width:'100%'}} /></div><b>4 lakh+ jobs</b></div></div>
            <div className="mg-chart"><h4>Investment figures</h4><small>Local park report compared with the wider five-year state initiative ambition. Different geographic scopes and reporting periods; not directly comparable.</small><div className="mg-bar-row"><span>Yenkathala Mobility Valley Park (2025 report)</span><div className="mg-track"><div className="mg-fill" style={{width:'0.09%'}} /></div><b>₹44.3 crore</b></div><div className="mg-bar-row"><span>Telangana Mobility Valley (2022–23 statewide target)</span><div className="mg-track"><div className="mg-fill" style={{width:'100%'}} /></div><b>₹50,000 crore</b></div><p style={{fontSize:14,color:'#526176',lineHeight:1.6}}>Values are shown for scale context only. The statewide ambition is not the investment amount allocated to Yenkathala alone.</p></div>
            <div className="mg-card"><h4>What to monitor next</h4><ul className="mg-list"><li>TGIIC tenders, contracts and visible infrastructure progress.</li><li>Construction and commissioning of testing labs and proving-ground facilities.</li><li>Published tenant agreements, company investments and operating approvals.</li><li>Utility availability, access-road works and environmental clearances.</li><li>Actual operating companies, employment and occupancy—not announcements alone.</li></ul></div>
          </div>
          <h3 className="mg-heading">What industrial growth could mean for land and services</h3>
          <div className="mg-bottom">
            <div className="mg-card"><h4>Potential demand channels</h4><ul className="mg-list"><li>Workforce accommodation, if jobs are created and filled locally.</li><li>Food, retail, vehicle services, healthcare and education.</li><li>Industrial suppliers and logistics, where zoning and access permit.</li><li>Weekend or second-home demand, depending on amenities, water and maintenance.</li></ul></div>
            <div className="mg-card"><h4>Buyer due-diligence essentials</h4><ul className="mg-list"><li>Title chain, encumbrance certificate, litigation and survey boundaries.</li><li>Land-use zoning, master-plan reservations, layout approval and conversion status.</li><li>Applicable DTCP/HMDA or other competent-authority approvals.</li><li>Legal road access, water, electricity, drainage and flood risk.</li><li>Registered comparable sale deeds, resale liquidity and documented project promises.</li></ul></div>
          </div>
          <div className="mg-note"><b>Balanced outlook:</b> Mominpet is an emerging location to monitor because of the state-identified Yenkathala mobility cluster. The outlook could improve if facilities are built, operations begin and access infrastructure advances. Delays, low occupancy, incomplete utilities, planning restrictions or weak buyer demand could limit the effect. No guaranteed appreciation or assured returns are established by this report.</div>
          <div className="mg-source"><strong>Sources &amp; references</strong><p>These references support the regional context, mobility-cluster description and reported figures. The source scopes and dates differ; figures are presented with those qualifications.</p><div><a href="https://invest.telangana.gov.in/sectors/automobiles-auto-components-and-ev/" target="_blank" rel="noopener noreferrer">https://invest.telangana.gov.in/sectors/automobiles-auto-components-and-ev/</a><br/><a href="https://www.newindianexpress.com/states/telangana/2025/Apr/30/industries-minister-d-sridhar-babu-unveils-plan-for-industrial-parks-in-every-telangana-constituency" target="_blank" rel="noopener noreferrer">https://www.newindianexpress.com/states/telangana/2025/Apr/30/industries-minister-d-sridhar-babu-unveils-plan-for-industrial-parks-in-every-telangana-constituency</a><br/><a href="https://invest.telangana.gov.in/wp-content/uploads/2023/06/Final-Annual-Report-2003_A4_compressed.pdf" target="_blank" rel="noopener noreferrer">https://invest.telangana.gov.in/wp-content/uploads/2023/06/Final-Annual-Report-2003_A4_compressed.pdf</a><br/><a href="https://invest.telangana.gov.in/sectors/electronics-and-semiconductors/" target="_blank" rel="noopener noreferrer">https://invest.telangana.gov.in/sectors/electronics-and-semiconductors/</a><br/><a href="https://shankarpallymunicipality.telangana.gov.in/pages/master-plan-details" target="_blank" rel="noopener noreferrer">https://shankarpallymunicipality.telangana.gov.in/pages/master-plan-details</a></div><p>Road distances and claims for a particular plot should be checked from the exact survey number/project entrance before publication.</p></div>
        </div>
      </section>

      {/* ── Section: Live Connectivity Map ── */}
      <section id="map" className="map-section">
        <div className="section-kicker">04B / LOCATION &amp; CONNECTIVITY</div>
        <div className="map-heading">
          <div><h2>Mominpet connectivity<br /><span>to Hyderabad & airport</span></h2></div>
          <p>See the calculated road distance and estimated driving duration from The Celebrity Valley / Ramnathgudpalle site reference to each key destination. Select any destination to highlight its route.</p>
        </div>
        <LiveMap />
      </section>

      <section id="features" className="white-section features">
        <div className="section-kicker">05 / PROJECT FEATURES</div>
        <div className="section-head dark"><h2>The details<br /><span>that matter.</span></h2><p>Presented in the requested priority order, with a clean white canvas and illuminated green-blue cards for quick scanning.</p></div>
        <div className="feature-grid">{features.map((feature, i) => <button className="feature-card" key={feature.title} onClick={() => setActiveFeature(feature)} aria-label={`Open ${feature.title} feature details`}><div className="feature-card-photo"><img src={feature.image} alt={feature.alt || feature.title} loading="lazy" /><span className="feature-num">{String(i+1).padStart(2,'0')}</span><span className="feature-icon" aria-hidden="true">{feature.icon}</span><span className="check">↗</span></div><div className="feature-card-copy"><h3>{feature.title}</h3><p>{feature.text}</p><span className="card-line" /><span className="feature-open">View details ↗</span></div></button>)}</div>
        
<p>
  Interested in these amenities?{' '}
  <a href="#pricing">
    Explore The Celebrity Valley plot prices and sizes →
  </a>
</p>

      </section>

      <section id="pricing" className="pricing-section">
        <div className="pricing-orb" />
        <div className="section-kicker light">06 / PLOT DETAILS</div>
        <div className="pricing-layout">
          <div className="price-copy">
            <p className="mini-label">A SIMPLE START</p>
            <h2>242 sq.yd. farm plots<br />
            <br></br><span>from ₹11,99,999.</span></h2>
                     

            <p>Premium farm land plots with a net plot size of 242 sq. yards, based on the project's pricing information.</p>
            <div className="price-big"><small>FROM</small><strong>₹ 11,99,999.</strong><span>Total plot price*</span></div>
            <div className="pricing-actions"><button className="primary light-button" onClick={() => scrollToId('emi')}>Calculate EMI <span>↗</span></button><button className="ghost ghost-light" onClick={() => openBooking('Book a plot')}>Book Plot</button></div>
            
<p>
  Want to visit the project?{' '}
  <a href="#contact">
    Contact Aurov Projects for a site visit →
  </a>
</p>

          </div>
          <div className="price-card">
            <div className="price-row featured"><span>Plot size</span><b>242 Sq. Yards <small>net.</small></b></div>
            <div className="price-row"><span>Basic plot price</span><b>₹4,999 / sq.yd <small>net.</small></b></div>
            <div className="price-row"><span>Total plot price</span><b>₹11,99,999</b></div>
            <div className="price-row"><span>Booking amount</span><b>₹1,00,000</b></div>
            <div className="price-note"><strong>Additional charges</strong><p>East / North: ₹100 per sq. yard<br />Northeast corner: ₹200 per sq. yard<br />60 ft road: ₹250 per sq. yard, in addition to the basic price, facing & corner charge.</p></div>
            <small className="asterisk">*As stated in the project information. Payment options A/B/C contain placeholders and are not displayed as confirmed terms.</small>
          </div>
        </div>
      </section>

      <EmiCalculator />

      <R1ZoneSection onBook={openBooking} />

      <JourneySection onBook={openBooking} />

      <section id="contact" className="contact-section">
        <div className="contact-glow" />
        <div className="contact-inner">
          <div className="contact-brand"><img src={logo} alt="Aurov Projects" /><p>The Celebrity Valley · Premium farmland. Thoughtfully planned.</p></div>
          <div className="contact-copy"><div className="section-kicker light">10 / ENQUIRE</div><h2>Ready to explore<br /><span>your plot?</span></h2><p>Speak with the Aurov Projects team for project details, availability and documentation.</p><div className="contact-details"><a href="tel:+918977384773">+91 89773 84773</a><a href="tel:+918897855535">+91 88978 55535</a></div><div className="contact-actions"><button className="primary" onClick={() => openBooking('Book a site visit')}>Book a Site Visit ↗</button><button className="brochure-link" onClick={() => setBrochureOpen(true)}>Request brochure ↓</button></div></div>
        </div>

        <footer className="aurov-footer" id="site-footer">
          <div className="footer-cta-panel">
            <div className="footer-cta-intro"><span className="footer-kicker">YOUR NEXT CHAPTER STARTS HERE</span><h2>Book a site visit<br /><em>at The Celebrity Valley.</em></h2><p>Explore The Celebrity Valley and take the next step towards a greener tomorrow.</p></div>
            <a className="footer-cta-action" href="tel:+918977384773"><span className="footer-action-icon">☎</span><span><b>Talk to our team</b><small>Get project guidance</small></span></a>
            <button type="button" className="footer-cta-action footer-cta-button" onClick={() => openBooking('Book a site visit')}><span className="footer-action-icon">⌖</span><span><b>Plan a site visit</b><small>Experience the location</small></span></button>
            <button type="button" className="footer-book-button" onClick={() => setProjectDetailsOpen(true)}>View project details <span>↗</span></button>
          </div>
          <div className="footer-main-grid">
            <div className="footer-brand-column"><a className="footer-logo-link" href="#home" aria-label="Aurov Projects home"><img src={logo} alt="Aurov Projects logo" /></a><h3>Invest in land.<br /><span>Invest in a better tomorrow.</span></h3><p>Thoughtfully presented open-plot and farmland opportunities with a focus on planning, transparency and a greener setting.</p><div className="footer-socials" aria-label="Aurov Projects social media"><a href="https://www.facebook.com/share/1DjxeAhTU3/" target="_blank" rel="noreferrer" aria-label="Facebook" className="footer-social-fb" title="Facebook"><IconFacebook /></a><a href="https://www.instagram.com/aurovprojects/" target="_blank" rel="noreferrer" aria-label="Instagram" className="footer-social-ig" title="Instagram"><IconInstagram /></a><a href="https://youtube.com/@aurovprojects" target="_blank" rel="noreferrer" aria-label="YouTube" className="footer-social-yt" title="YouTube"><IconYouTube /></a><a href="https://www.linkedin.com/company/aurovprojects/" target="_blank" rel="noreferrer" aria-label="LinkedIn" className="footer-social-li" title="LinkedIn"><IconLinkedIn /></a><button type="button" onClick={() => window.dispatchEvent(new CustomEvent('openWaWidget'))} aria-label="WhatsApp" className="footer-social-wa-btn" title="WhatsApp"><IconWhatsApp /></button></div><b className="footer-handle">@aurovprojects</b></div>
            <nav className="footer-link-column" aria-label="Quick links"><h3>Quick links</h3><a href="#home">Home</a><a href="#about">About us</a><a href="#layout">3D Layout</a><a href="#pricing">Our projects</a><a href="#gallery">Gallery</a><a href="#about">Managing director</a><a href="#contact">Contact us</a></nav>
            <nav className="footer-link-column" aria-label="Projects"><h3>Our projects</h3><a href="#pricing">The Celebrity Valley</a><a href="#pricing">Plot options & pricing</a><a href="#map">Location & connectivity</a><a href="#legal">Layout & verification</a><a href="#about">Future developments</a></nav>
            <nav className="footer-link-column" aria-label="Services"><h3>Explore</h3><a href="#features">Project features</a><a href="#pricing">Plot booking</a><a href="#map">Site location</a><a href="#emi">EMI calculator</a><a href="#legal">Documentation guidance</a><a href="/hrms-backup.html">HRMS Backup Information</a><a href="/hrms-backup-privacy-policy.html">HRMS Backup Privacy Policy</a></nav>
            <div className="footer-contact-column"><h3>Contact us</h3><a className="footer-contact-item" href="tel:+918977384773"><span>☎</span><span><b>+91 89773 84773</b><small>Project enquiries</small></span></a><a className="footer-contact-item" href="tel:+918897855535"><span>☎</span><span><b>+91 88978 55535</b><small>Booking assistance</small></span></a><button type="button" className="footer-contact-item footer-wa-contact-btn" onClick={() => window.dispatchEvent(new CustomEvent('openWaWidget'))}><span><IconWhatsApp /></span><span><b>WhatsApp us</b><small>Chat with our team</small></span></button><p className="footer-contact-note">Ask us about plot availability, project details and arranging a visit.</p><div className="footer-trust-pills"><span>◈ Clear information</span><span>⌖ Site visit support</span><span>↗ Customer assistance</span></div></div>
          </div>
          <div className="footer-landscape-message"><span>LAND TODAY</span><strong>A greener tomorrow.</strong><a href="#home" aria-label="Back to top">↑</a></div>
          <div className="footer-bottom"><span>© 2026 Aurov Projects. All rights reserved.</span><div><a href="#legal">Project verification</a><a href="#contact">Contact</a></div><span className="footer-bottom-handle">@aurovprojects</span></div>
        </footer>
      </section>

      {/* ── Full-screen Interactive 3D Layout (Separate page overlay navigation) ─────────────────── */}
      {layout3dOpen && (
        <div className="layout3d-fullscreen-overlay" role="dialog" aria-modal="true" aria-label="Interactive 3D layout viewer">
          {/* Header bar styled with Aurov brand identity */}
          <div className="layout3d-fs-header">
            <div className="layout3d-fs-brand-wrap">
              <div className="layout3d-fs-brand-pill" title="The Celebrity Valley">
                <img src="/logo.png" alt="The Celebrity Valley" className="layout3d-fs-cv-logo" />
              </div>
              <div className="layout3d-fs-info">
                <div className="layout3d-fs-title-row">
                  <h2>Interactive 3D Layout <small className="layout3d-fs-by">· Aurov Projects</small></h2>
                  <span className="layout3d-disclaimer-pill">Visual representation only · Not 100% accurate</span>
                </div>
              </div>
            </div>
            <div className="layout3d-fs-actions">
              <button
                type="button"
                className="layout3d-fs-enquire"
                onClick={() => { closeLayoutFullscreen(); openBooking('Book a plot'); }}
              >
                Enquire about a plot ↗
              </button>
              <button
                type="button"
                className="layout3d-fs-close"
                onClick={closeLayoutFullscreen}
                aria-label="Close 3D layout viewer"
              >
                ✕ Close
              </button>
            </div>
          </div>
          {/* Full-screen 3D viewer */}
          <div className="layout3d-host layout3d-host--fullscreen">
            <Layout3DViewer />
          </div>
        </div>
      )}

      {activeFeature && <div className="feature-modal" role="dialog" aria-modal="true" onClick={() => setActiveFeature(null)}>
        <div className="feature-modal-card" onClick={(e) => e.stopPropagation()}>
          <button className="feature-modal-close" onClick={() => setActiveFeature(null)} aria-label="Close feature details">×</button>
          <div className="feature-modal-image"><img src={activeFeature.image} alt={activeFeature.title} />{activeFeature.image2 && <img className="feature-modal-image-secondary" src={activeFeature.image2} alt={`${activeFeature.title} reference`} />}</div>
          <div className="feature-modal-content">
            <span className="feature-modal-number">AUROV PROJECTS · {String(features.indexOf(activeFeature)+1).padStart(2,'0')}</span>
            <div className="feature-modal-icon">{activeFeature.icon}</div>
            <h2>{activeFeature.title}</h2>
            <p className="feature-modal-lead">{activeFeature.text}</p>
            <p>{activeFeature.detail}</p>
            {activeFeature.imageCaption && <div className="feature-reference-note">{activeFeature.imageCaption}<br /><span>Reference imagery only — not a photograph of The Celebrity Valley.</span></div>}
            <button className="primary" onClick={() => { setActiveFeature(null); scrollToId('contact'); }}>Enquire about The Celebrity Valley <span>↗</span></button>
          </div>
        </div>
      </div>}
      {projectDetailsOpen && <div className="project-details-overlay" role="dialog" aria-modal="true" aria-labelledby="project-details-title" onClick={() => setProjectDetailsOpen(false)}>
        <div className="project-details-card" onClick={(e) => e.stopPropagation()}>
          <button type="button" className="booking-close" onClick={() => setProjectDetailsOpen(false)} aria-label="Close project details">×</button>
          <div className="project-details-top"><span className="project-status-pill"><i /> ONGOING PROJECT</span><span>AUROV PROJECTS</span></div>
          <h2 id="project-details-title">The <em>Celebrity Valley</em></h2>
          <p className="project-details-location">⌖ Ramnathgudpalle · near Mominpet</p>
          <p className="project-details-intro">Explore a green farm-living plot concept with open space, planned internal roads and project information designed to help you make an informed decision.</p>
          <div className="project-details-facts"><div><small>INDICATIVE PLOT SIZE</small><b>242 Sq. Yards</b></div><div><small>INDICATIVE PRICE</small><b>₹11,99,999/-</b></div><div><small>PROJECT FOCUS</small><b>Green farm-living</b></div></div>
          <p className="project-details-disclaimer">*Price, availability, approvals, title and plot details must be confirmed and independently verified before commitment.</p>
          <div className="project-details-actions"><button type="button" className="primary" onClick={() => { setProjectDetailsOpen(false); openBooking('Book a site visit'); }}>Book a site visit ↗</button><button type="button" className="secondary-action" onClick={() => { setProjectDetailsOpen(false); openBooking('Book a plot'); }}>Enquire about a plot</button><button type="button" className="project-details-brochure" onClick={() => { setProjectDetailsOpen(false); setDocumentIntent('brochure'); setBrochureSubmitted(false); setBrochureOpen(true); }}>Request brochure ↓</button><button type="button" className="project-details-poster" onClick={() => { setProjectDetailsOpen(false); setDocumentIntent('poster'); setBrochureSubmitted(false); setBrochureOpen(true); }}>View flyer / poster ↗</button></div>
        </div>
      </div>}
      {bookingOpen && <div className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title" onClick={() => setBookingOpen(false)}>
        <div className="booking-card" onClick={(e) => e.stopPropagation()}>
          <button className="booking-close" onClick={() => setBookingOpen(false)} aria-label="Close booking form">×</button>
          {!bookingSubmitted ? <>
            <div className="booking-visual"><div className="booking-badge">CELEBRITY VALLEY</div>{plotPrefill && <div className="booking-plot-badge">📍 Plot {plotPrefill} — selected from 3D layout</div>}<h2 id="booking-title">{bookingIntent === 'Book a site visit' ? 'Plan your site visit.' : 'Book your plot.'}</h2><p>Ramnathgudpalle · near Mominpet</p><div className="booking-quick"><span>242 Sq. Yards</span><span>₹11,99,999/-</span><span>₹1,00,000 booking*</span></div></div>
            <form className="booking-form" onSubmit={async (e) => { e.preventDefault(); const fd = new FormData(e.target); await submitToSheets({ type: 'Booking Enquiry', intent: bookingIntent, name: fd.get('name') || '', mobile: fd.get('mobile') || '', email: fd.get('email') || '', visitDate: fd.get('visitDate') || '', plotNo: fd.get('plotNo') || '', plotSize: fd.get('plotSize') || '', interest: fd.get('interest') || bookingIntent }); setBookingSubmitted(true); }}>
              <span className="section-kicker">AUROV PROJECTS · {bookingIntent.toUpperCase()}</span>
              <h3>Tell us how to reach you</h3>
              <label>Full name<input required name="name" placeholder="Enter your name" /></label>
              <label>Mobile number<input required name="mobile" type="tel" inputMode="numeric" pattern="[0-9 +()-]{10,15}" placeholder="Enter mobile number" /></label>
              <label>Email (optional)<input name="email" type="email" placeholder="you@example.com" /></label>
              {bookingIntent === 'Book a site visit' && <label>Preferred site visit date (optional)<input name="visitDate" type="date" min={new Date().toISOString().slice(0,10)} /></label>}
              {(bookingIntent === 'Book a plot' || bookingIntent === 'Check plot availability') && <div className="booking-two-col"><label>Plot number <small style={{fontWeight:400,color:'#8a96a3'}}>(optional)</small><input name="plotNo" defaultValue={plotPrefill} placeholder="Enter plot no. / preferred plot" /></label><label>Plot size<select name="plotSize" defaultValue="242 Sq. Yards"><option>242 Sq. Yards</option><option>Other / discuss</option></select></label></div>}
              <label>What would you like?<select name="interest" value={bookingIntent} onChange={(e) => setBookingIntent(e.target.value)}><option>Book a plot</option><option>Book a site visit</option><option>Check plot availability</option><option>Request a callback</option></select></label>
              <div className="booking-actions"><button className="primary" type="submit">Submit enquiry ↗</button><button type="button" className="secondary-action" onClick={() => { setBookingOpen(false); setBrochureSubmitted(false); setBrochureOpen(true); }}>Request brochure</button></div>
              <small>Static demo form — connect this form to your CRM/backend before accepting live bookings.</small>
            </form>
          </> : <div className="booking-success"><div className="success-icon">✓</div><span className="section-kicker">ENQUIRY RECEIVED</span><h2>Thank you.</h2><p>Your {bookingIntent.toLowerCase()} enquiry for The Celebrity Valley has been captured in this demo. For live bookings, connect this form to your preferred CRM, email or backend.</p><div className="booking-actions"><a className="primary" href="/brochures/The-Celebrity-Valley-Brochure.pdf" target="_blank" rel="noreferrer">Open / Download Brochure ↗</a><a className="secondary-action" href="tel:+918977384773">Call Aurov Projects</a></div></div>}
        </div>
      </div>}
      {brochureOpen && <div className="booking-modal brochure-modal" role="dialog" aria-modal="true" aria-labelledby="brochure-title" onClick={() => setBrochureOpen(false)}>
        <div className="booking-card" onClick={(e) => e.stopPropagation()}>
          <button className="booking-close" onClick={() => setBrochureOpen(false)} aria-label="Close brochure form">×</button>
          {!brochureSubmitted ? <>
            <div className="booking-visual"><div className="booking-badge">AUROV PROJECTS</div><h2 id="brochure-title">{documentIntent === 'poster' ? 'Get the project poster.' : 'Get the brochure.'}</h2><p>The Celebrity Valley · Ramnathgudpalle · near Mominpet</p><div className="booking-quick"><span>{documentIntent === 'poster' ? 'Project flyer / poster' : 'Project brochure'}</span><span>Project information</span><span>PDF access</span></div></div>
            <form className="booking-form" onSubmit={async (e) => { e.preventDefault(); const fd = new FormData(e.target); await submitToSheets({ type: documentIntent === 'poster' ? 'Poster Request' : 'Brochure Request', name: fd.get('name') || '', mobile: fd.get('mobile') || '', email: fd.get('email') || '', document: documentIntent }); setBrochureSubmitted(true); }}>
              <span className="section-kicker">AUROV PROJECTS · {documentIntent === 'poster' ? 'POSTER REQUEST' : 'BROCHURE REQUEST'}</span>
              <h3>Enter your details to continue</h3>
              <label>Full name<input required name="name" placeholder="Enter your name" /></label>
              <label>Mobile number<input required name="mobile" type="tel" inputMode="numeric" pattern="[0-9 +()-]{10,15}" placeholder="Enter mobile number" /></label>
              <label>Email (optional)<input name="email" type="email" placeholder="you@example.com" /></label>
              <div className="booking-actions"><button className="primary" type="submit">Continue to {documentIntent === 'poster' ? 'poster' : 'brochure'} ↗</button><button className="secondary-action" type="button" onClick={() => setBrochureOpen(false)}>Cancel</button></div>
              <small>Static demo form — connect this form to your CRM/backend before collecting live enquiries.</small>
            </form>
          </> : <div className="booking-success"><div className="success-icon">✓</div><span className="section-kicker">DETAILS RECEIVED</span><h2>{documentIntent === 'poster' ? 'Your project poster is ready.' : 'Your brochure is ready.'}</h2><p>Open the {documentIntent === 'poster' ? 'flyer / poster' : 'brochure'} for The Celebrity Valley.</p><div className="booking-actions"><a className="primary" href={documentIntent === 'poster' ? '/media/The-Celebrity-Valley-Flyer-Poster.pdf' : '/brochures/The-Celebrity-Valley-Brochure.pdf'} target="_blank" rel="noreferrer" download>Open / Download The Celebrity Valley {documentIntent === 'poster' ? 'Flyer / Poster' : 'Brochure'} ↗</a><button className="secondary-action" onClick={() => { setBrochureSubmitted(false); setBrochureOpen(false); }}>Close</button></div></div>}
        </div>
      </div>}
      {projectPosterOpen && <div className="project-poster-modal" role="dialog" aria-modal="true" aria-label="The Celebrity Valley project poster" onClick={() => setProjectPosterOpen(false)}>
        <div className="project-poster-card" onClick={(e) => e.stopPropagation()}>
          <button className="project-poster-close" onClick={() => setProjectPosterOpen(false)} aria-label="Close project poster">×</button>
          <iframe src="/media/The-Celebrity-Valley-Flyer-Poster.pdf#toolbar=1&navpanes=0" title="The Celebrity Valley flyer and poster PDF" />
        </div>
      </div>}
      {activeImage && <div className="lightbox" onClick={() => setActiveImage(null)}><button className="close-lightbox" onClick={() => setActiveImage(null)}>×</button><img src={activeImage.src} alt={activeImage.alt || activeImage.title} /><div><span>{activeImage.tag}</span><b>{activeImage.title}</b></div></div>}
      <div className={`property-chat-widget ${chatOpen ? 'is-chat-active' : ''}`}>
        {chatOpen && <section className="property-chat-panel" aria-label="Aurov Projects AI property guide">
          <header className="property-chat-header"><span className="property-chat-logo">✦</span><div><strong>Aurov Property Guide</strong><small>Smart real-estate assistance</small></div><button type="button" onClick={() => setChatOpen(false)} aria-label="Close chat">×</button></header>
          <div className="property-chat-suggestions">{['What is the plot price?','Which documents should I check?','How do I book a site visit?'].map(q=><button key={q} type="button" onClick={() => { setChatInput(q); }}>{q}</button>)}</div>
          <div className="property-chat-messages" aria-live="polite">{chatMessages.map((m,i)=><div key={i} className={`property-chat-message ${m.role}`}>{m.text}</div>)}</div>
          <form className="property-chat-form" onSubmit={sendChatMessage}><input value={chatInput} onChange={e=>setChatInput(e.target.value)} placeholder="Ask about the property…" aria-label="Your question" /><button type="submit" aria-label="Send question">➤</button></form>
          <p className="property-chat-note">Automated guidance based on website information. Verify legal and live availability details with the project team.</p>
        </section>}
        <button className={`property-chat-launcher ${chatOpen ? 'is-open' : ''}`} type="button" onClick={() => setChatOpen(v=>!v)} aria-label={chatOpen ? 'Close property guide' : 'Open AI property guide'}><span>{chatOpen ? '×' : '✦'}</span>{!chatOpen && <i>Ask us</i>}</button>
      </div>
      {/* ── 3D Layout Floating Button (same style like WhatsApp) ── */}
      {!layout3dOpen && (
        <div className={`layout3d-float-widget ${chatOpen ? 'layout3d-float-widget--chat-open' : ''}`}>
          <span className="layout3d-float-pill">
            Explore <b>3D Layout</b> ↗
          </span>
          <button
            className="layout3d-float-launcher"
            type="button"
            onClick={() => {
              const el = document.getElementById('layout');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
              openLayoutFullscreen();
            }}
            aria-label="Open interactive 3D layout"
            title="Explore 3D Plot Layout"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
            <span className="layout3d-float-badge" aria-hidden="true">3D</span>
            <span className="layout3d-float-pulse" aria-hidden="true" />
          </button>
        </div>
      )}
      <WhatsAppWidget chatOpen={chatOpen} />
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
