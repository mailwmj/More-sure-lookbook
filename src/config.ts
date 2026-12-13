export const brand = 'MORE SURE | 默许视觉'
export const season = 'Autumn / Winter 2026'
export const covers = [34,23,15]
export const gallery = [4, 18, 40, 20, 2, 21, 39, 17, 52, 27, 43, 8, 26, 31, 5]
export const chapter = (id:number) => id < 18 ? 'house' : id <= 30 ? 'stars' : 'snow'
export const stories = {
  stars: {
    number: '02', name:'After Dark', images:[20,18,19,22,23,26,27,21,24,28],
    copy:'A line of brass buttons picks up the light. Against the blue of the set, the dress almost disappears into the night.',
    item:'DRESS', detail:'A high collar, short sleeves and a dropped waist. The pleated skirt opens with each step, then falls back into a straight line.'
  },
  house:{
    number:'03',name:'Chalk House',images:[4,2,3,5,15,16,6,8,10,1],
    copy:'One white line draws a house on the green wall. A red skirt and scattered dots of light bring the room to life.',
    item:'SKIRT',detail:'A short hem in bright red, dotted with white. A fine black knit and a pair of narrow heels keep the silhouette spare.'
  },
  snow:{
    number:'01', name:'First Snow',images:[40,39,32,45,52,44,37,42,48,43,47],
    copy:'A village in miniature, a dusting of snow. Soft ivory knits meet the first blue light of a winter morning.',
    detail:'A small house fits into the palm of a hand. A braid, a line of trees and a wool collar shift the scale of this winter landscape.'
  }
}
