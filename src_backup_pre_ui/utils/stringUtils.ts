export const capitalizeName = (name: string): string => {
 return name
 .toLowerCase()
 .split(' ')
 .map(word => {
 // Don't capitalize small connection words in Portuguese
 const connections = ['de', 'do', 'da', 'dos', 'das', 'e'];
 if (connections.includes(word)) return word;
 return word.charAt(0).toUpperCase() + word.slice(1);
 })
 .join(' ');
};

export const normalizeDate = (date: Date | string | number): Date => {
 if (date instanceof Date) return date;
 return new Date(date);
};
