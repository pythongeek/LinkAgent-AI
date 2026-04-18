import { PrismaClient } from '@prisma/client';
import { TrendAnalyzer } from './trendAnalyzer';
import { logger } from '../utils/logger';

/**
 * Trend Monitor Service
 * 
 * Monitors trending topics and alerts users about:
 * 1. New trending topics in their industry
 * 2. Rising search terms
 * 3. Content opportunities
 */
export class TrendMonitorService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Check trending topics daily
   */
  async checkTrendingTopics(): Promise<void> {
    try {
      logger.info('[Trend Monitor] Checking trending topics...');

      const analyzer = new TrendAnalyzer();
      
      // Get trending topics
      const trending = await analyzer.getTrendingTopics('business', 20);

      // Get users with topic alerts enabled
      const users = await this.prisma.user.findMany({
        select: { id: true },
      });

      // Batch DB inserts to solve N+1 DB query performance bottleneck
      const topicAlerts = [];
      for (const user of users) {
        // Check if any trending topics match user's interests
        // (In a real implementation, you'd check against user's interests)
        for (const trend of trending.slice(0, 5)) {
          // Add alert to batch instead of sequentially inserting
          topicAlerts.push({
            userId: user.id,
            topic: trend.title,
            alertType: 'trending_topic',
            message: `Trending: "${trend.title}" - Consider creating content about this topic.`,
          });
        }
      }

      if (topicAlerts.length > 0) {
        await this.prisma.topicAlert.createMany({
          data: topicAlerts,
        });
      }

      logger.info('[Trend Monitor] Trend check completed');
    } catch (error) {
      logger.error('[Trend Monitor] Error:', error);
    }
  }

  /**
   * Monitor specific topics for users
   */
  async monitorUserTopics(userId: string, topics: string[]): Promise<void> {
    try {
      const analyzer = new TrendAnalyzer();

      // Parallelize API calls using Promise.all
      const scorePromises = topics.map(topic =>
        analyzer.calculateOpportunityScore(topic)
          .then(score => ({ topic, score }))
      );

      const scores = await Promise.all(scorePromises);

      // Batch DB inserts for high opportunity scores
      const alertsToCreate = scores
        .filter(s => s.score.score >= 70)
        .map(s => ({
          userId,
          topic: s.topic,
          alertType: 'opportunity',
          message: `High opportunity score (${s.score.score}/100) for "${s.topic}". Great time to create content!`,
        }));

      if (alertsToCreate.length > 0) {
        await this.prisma.topicAlert.createMany({
          data: alertsToCreate,
        });
      }
    } catch (error) {
      logger.error('Monitor user topics error:', error);
    }
  }
}
