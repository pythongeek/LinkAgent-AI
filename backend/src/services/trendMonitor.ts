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

      // ⚡ Bolt Optimization: Resolved N+1 query problem by aggregating
      // the data in a loop and using createMany() outside the loop.
      const alertsData = [];

      for (const user of users) {
        // Check if any trending topics match user's interests
        // (In a real implementation, you'd check against user's interests)
        for (const trend of trending.slice(0, 5)) {
          alertsData.push({
            userId: user.id,
            topic: trend.title,
            alertType: 'trending_topic',
            message: `Trending: "${trend.title}" - Consider creating content about this topic.`,
          });
        }
      }

      if (alertsData.length > 0) {
        await this.prisma.topicAlert.createMany({
          data: alertsData,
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

      // ⚡ Bolt Optimization: Use Promise.all to fetch opportunity scores concurrently
      // and replaced sequential prisma.topicAlert.create() with createMany()
      const scores = await Promise.all(
        topics.map((topic) => analyzer.calculateOpportunityScore(topic))
      );

      const alertsData = [];

      for (let i = 0; i < topics.length; i++) {
        const topic = topics[i];
        const score = scores[i];

        // If score is high, create alert
        if (score.score >= 70) {
          alertsData.push({
            userId,
            topic,
            alertType: 'opportunity',
            message: `High opportunity score (${score.score}/100) for "${topic}". Great time to create content!`,
          });
        }
      }

      if (alertsData.length > 0) {
        await this.prisma.topicAlert.createMany({
          data: alertsData,
        });
      }
    } catch (error) {
      logger.error('Monitor user topics error:', error);
    }
  }
}
