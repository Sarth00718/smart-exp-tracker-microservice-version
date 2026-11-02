import Achievement from '../models/Achievement.js';
import UserStats from '../models/UserStats.js';
import { getBadgeInfo } from '../utils/badgeInfo.js';
import { publishEvent } from '../../../../shared/utils/rabbitmq.js';
import { EVENTS } from '../../../../shared/constants/events.js';
import { logger } from '../../../../shared/utils/logger.js';

export const awardBadge = async (userId, badgeName, badgeType) => {
  try {
    const existing = await Achievement.findOne({ userId, badgeName });
    if (existing) return false;

    const ach = await Achievement.create({ userId, badgeName, badgeType });
    publishEvent(EVENTS.ACHIEVEMENT_UNLOCKED, {
      userId: userId.toString(),
      badgeName,
      badgeType,
      earnedAt: ach.earnedAt
    }).catch(() => {});
    return true;
  } catch (error) {
    if (error.code !== 11000) {
      logger.error('Error awarding badge', { userId, badgeName, error: error.message });
    }
    return false;
  }
};

export const getAchievements = async (req, res, next) => {
  try {
    const achievements = await Achievement.find({ userId: req.userId }).sort({ earnedAt: -1 });

    const result = achievements.map((ach) => {
      const info = getBadgeInfo(ach.badgeName);
      return {
        badgeName: ach.badgeName,
        badgeType: ach.badgeType,
        title: info.title,
        icon: info.icon,
        description: info.description,
        earnedAt: ach.earnedAt
      };
    });

    res.json({ earned: result, new: [] });
  } catch (error) {
    next(error);
  }
};

