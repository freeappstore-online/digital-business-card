const paths = {
  cards: 'M6 3h12M4 6h16M4 9h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2ZM9 13h6',
  history: 'M3 11a9 9 0 1 1 2.4 7.1M3 5v6h6m3-4v5l3.5 2',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-5.5 5-5.5 15 0 20 5.5-5 5.5-15 0-20Z',
  back: 'm14.5 5-7 7 7 7',
  next: 'm9.5 5 7 7-7 7',
  plus: 'M5 12h14M12 5v14',
  close: 'M6 6l12 12M18 6 6 18',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  edit: 'm15 5 4 4M4 16 17 3a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1Z',
  open: 'M14 4h6v6M10 14 20 4M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7',
  qr: 'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM14 14h3v3h4m-7 0v4m4 0h3m0-8v.2',
  addContact: 'M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2m2-14v6m-3-3h6',
  phone: 'M6 3H4a2 2 0 0 0-2 2c.8 9 8 16.2 17 17a2 2 0 0 0 2-2v-3a2 2 0 0 0-1.5-2l-3.6-.9a2 2 0 0 0-2 .6L12.5 16A16 16 0 0 1 8 11.5l1.3-1.4a2 2 0 0 0 .6-2L9 4.5A2 2 0 0 0 7 3Z',
  email: 'M5 4h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM3 7l9 6 9-6',
  copy: 'M9 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM3 15V5a2 2 0 0 1 2-2h10',
  share: 'M12 15V2m-5 5 5-5 5 5M5 10H4v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V10h-1',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  camera: 'M4 6h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-3.5-3.5',
};

export function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={name === 'more' ? 3.4 : 1.8}
      strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
