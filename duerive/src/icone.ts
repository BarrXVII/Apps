const s = (d: string, v = 24) => `<svg viewBox="0 0 ${v} ${v}" fill="currentColor" aria-hidden="true">${d}</svg>`;
export const IC = {
  nave: s('<path d="M1.500 14.500h21c-.4 3.800-2.600 6.700-5.500 7H7c-3-.3-5.100-3.200-5.500-7z" stroke="#221633" stroke-width="1.600" stroke-linejoin="round"/><path d="M11 1.500h2V14h-2z"/><path d="M13.700 3c4.300 1.200 6.800 4.500 6.600 9.500h-6.600zM10.300 4.500C6.600 5.600 4 8.300 3.700 12.500h6.600z" stroke="#221633" stroke-width="1.200" stroke-linejoin="round"/>'),
  mappa: s('<path d="M8.500 3L2 5.500v15.500l6.500-2.500 7 2.500 6.500-2.500V3l-6.500 2.500zM9.500 5.300l5 1.800v11.600l-5-1.800z" fill-rule="evenodd"/>'),
  moneta: s('<circle cx="12" cy="12" r="10" fill="#d98a16" stroke="#221633" stroke-width="1.6"/><circle cx="12" cy="11.2" r="8" fill="#ffc23c"/><path d="M8 13.8l-.7-5 2.7 2L12 7.600l2 3.200 2.700-2-.7 5z" fill="#d98a16"/>'),
  goccia: s('<path d="M12 1.500C16 7 21 10.500 21 15.500a9 7.800 0 0 1-18 0C3 10.500 8 7 12 1.500z" fill="#a944f5" stroke="#221633" stroke-width="2"/>'),
  pausa: s('<rect x="5" y="4" width="5" height="16" rx="1.500"/><rect x="14" y="4" width="5" height="16" rx="1.500"/>'),
  ruota: s('<path d="M10 2h4l.6 2.700 2 .9 2.400-1.500 2.800 2.800L20.300 9.300l.9 2 2.700.6v4l-2.700.6-.9 2 1.500 2.400-2.800 2.800-2.400-1.500-2 .9L14 26h-4l-.6-2.900-2-.9L5 23.700l-2.800-2.800 1.500-2.400-.9-2L.1 16v-4l2.700-.7.9-2L2.200 6.900 5 4.100l2.400 1.500 2-.9z" transform="translate(.9 -.6) scale(.92)"/><circle cx="12" cy="12.300" r="3.800" fill="#33234d"/>'),
  spade: s('<path d="M3 2l4 .8L19.200 15l1.800-.8.9 1.700-2.500 1.400 3 3-1.900 1.900-3-3-1.400 2.500-1.700-.9.800-1.800L3 6.800zM21 2l-4 .8-3.700 3.700 3 3L20.200 5.600zM8.700 12.100L5 15.800l-1.800-.8-.9 1.700 2.500 1.400-3 3 1.900 1.900 3-3 1.400 2.500 1.700-.9-.8-1.800 3.100-3.100z"/>'),
  carte: s('<rect x="2" y="5" width="11" height="15" rx="2" transform="rotate(-10 7 12)"/><rect x="10.500" y="4" width="11" height="15" rx="2" transform="rotate(8 16 12)" stroke="#33234d" stroke-width="1.600"/>'),
  eroe: s('<path d="M4 12a8 9 0 0 1 16 0v7l-4.500 2v-7l1.500-2-5-1.500L7 12l1.500 2v7L4 19z"/><path d="M12 1l1.700 6h-3.400z"/>'),
};
