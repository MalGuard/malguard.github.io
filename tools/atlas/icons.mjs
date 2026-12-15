const paths={
  reset:'M4 10a8.4 8.4 0 1 1 1.6 8M4 4v6h6',
  folder:'M3 6a2 2 0 0 1 2-2h4l3 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
  play:'M6 4l13 8-13 8Z',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  close:'M6 6l12 12M18 6 6 18',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  copy:'M8 8h13v13H8zM15 4V3H3v12h1',
  compare:'M8 3v18M16 3v18M4 8h16M4 16h16',
  receipt:'M8 4H5q-1 0-1 1v16h16V5q0-1-1-1h-3M9 2h6v4H9zM8 13l3 3 5-6',
  workspace:'M2 4h20v16H2zM8 4v16M8 10h14',
  book:'M3 4h6q3 0 3 3 0-3 3-3h6v15h-6q-3 0-3 2 0-2-3-2H3zM12 7v13',
  example:'M9 3h6M10 3v6l-6 10q-.6 2 2 2h12q2.6 0 2-2L14 9V3M7 14h10',
  links:'M10 13a5 5 0 0 0 7.3.5l3-3a5 5 0 0 0-7-7L11 5.7M14 11a5 5 0 0 0-7.3-.5l-3 3a5 5 0 0 0 7 7l2.2-2.2',
  files:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4',
  mods:'M7 6h10q3 0 4 8t-6 2H9q-7 6-6-2t4-8zM6 11h4m-2-2v4m7-1h.3m2-2h.3',
  assistant:'M11 3q0 8-8 9 8 0 8 9 1-9 9-9-8-1-9-9zM19 2v5m-2.5-2.5h5',
  'agent-guard':'M4 5l8-3 8 3v6q0 6-8 11-8-5-8-11zM9 12l2 2 4-5',
  up:'M12 20V4M5 11l7-7 7 7',
  arrow:'M5 12h14m-6-6 6 6-6 6'
};
export function icon(key){
  return '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[key]+'"/></svg>';
}
