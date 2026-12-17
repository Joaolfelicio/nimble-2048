export const cases = [
  {
    name: 'Make the winning tile now',
    board: [[1024, 1024, 0, 0], [8, 4, 2, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
    acceptable: ['left', 'right']
  },
  {
    name: 'Merge two 256 tiles vertically',
    board: [[256, 8, 0, 0], [256, 4, 0, 0], [0, 2, 0, 0], [0, 0, 0, 0]],
    acceptable: ['up', 'down']
  },
  {
    name: 'Preserve the 128 tile in the upper-left corner',
    board: [[128, 64, 0, 0], [0, 32, 16, 0], [8, 4, 2, 0], [0, 0, 0, 0]],
    acceptable: ['up', 'left']
  },
  {
    name: 'Open two spaces on a full board',
    board: [[64, 32, 16, 8], [32, 16, 32, 4], [16, 8, 8, 2], [8, 4, 2, 2]],
    acceptable: ['left', 'right']
  }
];
