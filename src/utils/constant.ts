export const WeatherData = [
  {
    id: 1,
    title: 'Gurugram',
    temprature: '30°',
  },
  {
    id: 2,
    title: 'Air quality. 170',
    temprature: 'Moderate',
  },
  {
    id: 3,
    title: 'Gurugram',
    temprature: '30°',
  },
  {
    id: 4,
    title: 'Air quality. 170',
    temprature: 'Moderate',
  },
];

export const debounce = (func, delay) => {
  let timer;
  return (...args) => {
    clearTimeout(timer); // Clear the previous timer
    timer = setTimeout(() => {
      func(...args); // Execute the function after the delay
    }, delay);
  };
};

export const timeAgoShort = inputDate => {
  const now = new Date();
  const past = new Date(inputDate);
  const diffInSeconds = Math.floor((now - past) / 1000);

  const units = [
    {label: 'y', seconds: 365 * 24 * 60 * 60}, // years
    {label: 'mo', seconds: 30 * 24 * 60 * 60}, // months
    {label: 'w', seconds: 7 * 24 * 60 * 60}, // weeks
    {label: 'd', seconds: 24 * 60 * 60}, // days
    {label: 'hr', seconds: 60 * 60}, // hours
    {label: 'min', seconds: 60}, // minutes
    {label: 's', seconds: 1}, // seconds
  ];

  for (const unit of units) {
    const count = Math.floor(diffInSeconds / unit.seconds);
    if (count > 0) {
      return `${count}${unit.label}`;
    }
  }

  return 'now';
};

export const googleResult = [
  'All',
  'Products',
  'Visual matches',
  'About this image',
];

export enum PoseLandmarks {
  NOSE = 0,
  LEFT_EYE_INNER = 1,
  LEFT_EYE = 2,
  LEFT_EYE_OUTER = 3,
  RIGHT_EYE_INNER = 4,
  RIGHT_EYE = 5,
  RIGHT_EYE_OUTER = 6,
  LEFT_EAR = 7,
  RIGHT_EAR = 8,
  LEFT_MOUTH = 9,
  RIGHT_MOUTH = 10,
  LEFT_SHOULDER = 11,
  RIGHT_SHOULDER = 12,
  LEFT_ELBOW = 13,
  RIGHT_ELBOW = 14,
  LEFT_WRIST = 15,
  RIGHT_WRIST = 16,
  LEFT_PINKY = 17,
  RIGHT_PINKY = 18,
  LEFT_INDEX = 19,
  RIGHT_INDEX = 20,
  LEFT_THUMB = 21,
  RIGHT_THUMB = 22,
  LEFT_HIP = 23,
  RIGHT_HIP = 24,
  LEFT_KNEE = 25,
  RIGHT_KNEE = 26,
  LEFT_ANKLE = 27,
  RIGHT_ANKLE = 28,
  LEFT_HEEL = 29,
  RIGHT_HEEL = 30,
  LEFT_FOOT_INDEX = 31,
  RIGHT_FOOT_INDEX = 32,
}
