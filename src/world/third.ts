// C3. Which places belong to Circle 3. On its own, so the story can ask without the pictures.
const THIRD = ['corn', 'city', 'grillhouse', 'gold', 'goldnight', 'mill', 'altar'], FOURTH = ['metro4', 'chase4', 'roofs4', 'gold4', 'under4', 'heaven4', 'den4', 'vault4', 'wheel4'];
export const isC3 = (id: string) => THIRD.includes(id) || FOURTH.includes(id);
/** C4 */ export const isC4 = (id: string) => FOURTH.includes(id);
