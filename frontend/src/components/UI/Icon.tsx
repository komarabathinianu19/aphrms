const P: Record<string, string> = {
  search: 'M11 4a7 7 0 1 0 4.2 12.6l4.6 4.6 1.4-1.4-4.6-4.6A7 7 0 0 0 11 4Zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z',
  layers: 'm12 3 9 5-9 5-9-5 9-5Zm-7.6 9.2L12 16l7.6-3.8L21 13l-9 5-9-5 1.4-.8Zm0 4L12 20l7.6-3.8L21 17l-9 5-9-5 1.4-.8Z',
  download: 'M11 3h2v9.200l3.300-3.300 1.400 1.400L12 16 6.300 10.300l1.400-1.400L11 12.200V3ZM5 18h14v3H5v-3Z',
  play: 'M8 5v14l11-7L8 5Z',
  info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 5h2v2h-2V7Zm0 4h2v6h-2v-6Z',
  close: 'M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19 5 17.6 10.6 12 5 6.4 6.4 5Z',
  plus: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z',
  minus: 'M5 11h14v2H5z',
  top: 'M12 3 4 11h5v10h6V11h5L12 3Z',
  pin: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.500a2.500 2.500 0 1 1 0-5 2.500 2.500 0 0 1 0 5Z',
  route: 'M6 3a3 3 0 0 0-1 5.800V15a4 4 0 0 0 4 4h2.200l-1.100 1.100 1.400 1.400L15 18l-3.500-3.500-1.400 1.400L11.200 17H9a2 2 0 0 1-2-2V8.800A3 3 0 0 0 6 3Zm0 2a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm12 8a3 3 0 0 0-1 5.800 3 3 0 1 0 1-5.800Z',
  back: 'M20 11H7.800l5.600-5.600L12 4l-8 8 8 8 1.400-1.400L7.800 13H20v-2Z',
  link: 'M10.6 13.4a3 3 0 0 0 4.2 0l3-3a3 3 0 0 0-4.2-4.2l-1 1 1.400 1.400 1-1a1 1 0 0 1 1.400 1.400l-3 3a1 1 0 0 1-1.400 0l-1.400 1.400Zm2.800-2.800a3 3 0 0 0-4.200 0l-3 3a3 3 0 0 0 4.200 4.200l1-1-1.400-1.400-1 1a1 1 0 0 1-1.400-1.400l3-3a1 1 0 0 1 1.400 0l1.400-1.400Z',
  fullscreen: 'M7 14H5v5h5v-2H7v-3Zm-2-4h2V7h3V5H5v5Zm12 7h-3v2h5v-5h-2v3ZM14 5v2h3v3h2V5h-5Z',
  exitFullscreen: 'M5 16h3v3h2v-5H5v2Zm3-8H5v2h5V5H8v3Zm6 11h2v-3h3v-2h-5v5Zm2-11V5h-2v5h5V8h-3Z',
};
export function Icon({ name, size = 20 }: { name: keyof typeof P | string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d={P[name]} /></svg>;
}
