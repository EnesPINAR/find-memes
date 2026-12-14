import { ImageSourcePropType } from 'react-native';
import { UserBadgeProgress } from '../../services/api';

export const BADGE_IMAGES: Record<
  UserBadgeProgress['key'],
  Record<1 | 2 | 3 | 4, ImageSourcePropType>
> = {
  uploads: {
    1: require('../../../assets/badges/uploads_1.png'),
    2: require('../../../assets/badges/uploads_2.png'),
    3: require('../../../assets/badges/uploads_3.png'),
    4: require('../../../assets/badges/uploads_4.png'),
  },
  reports: {
    1: require('../../../assets/badges/reports_1.png'),
    2: require('../../../assets/badges/reports_2.png'),
    3: require('../../../assets/badges/reports_3.png'),
    4: require('../../../assets/badges/reports_4.png'),
  },
  tags: {
    1: require('../../../assets/badges/tags_1.png'),
    2: require('../../../assets/badges/tags_2.png'),
    3: require('../../../assets/badges/tags_3.png'),
    4: require('../../../assets/badges/tags_4.png'),
  },
  detective: {
    1: require('../../../assets/badges/detective_1.png'),
    2: require('../../../assets/badges/detective_2.png'),
    3: require('../../../assets/badges/detective_3.png'),
    4: require('../../../assets/badges/detective_4.png'),
  },
  ratings: {
    1: require('../../../assets/badges/ratings_1.png'),
    2: require('../../../assets/badges/ratings_2.png'),
    3: require('../../../assets/badges/ratings_3.png'),
    4: require('../../../assets/badges/ratings_4.png'),
  },
  saves: {
    1: require('../../../assets/badges/saves_1.png'),
    2: require('../../../assets/badges/saves_2.png'),
    3: require('../../../assets/badges/saves_3.png'),
    4: require('../../../assets/badges/saves_4.png'),
  },
};
