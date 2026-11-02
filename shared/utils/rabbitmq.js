import amqp from 'amqplib';
import { logger } from './logger.js';
import { EXCHANGES } from '../constants/events.js';

let connection = null;
let channel = null;
let isConnecting = false;

export const connectRabbitMQ = async (url = process.env.RABBITMQ_URL || 'amqp://localhost:5672') => {
  if (channel) return { connection, channel };
  if (isConnecting) {
    // Wait briefly if currently connecting
    await new Promise(r => setTimeout(r, 500));
    if (channel) return { connection, channel };
  }

  isConnecting = true;
  try {
    connection = await amqp.connect(url);
    channel = await connection.createChannel();

    // Declare main topic exchange
    await channel.assertExchange(EXCHANGES.DOMAIN_EVENTS, 'topic', { durable: true });

    // Declare Dead Letter Exchange
    await channel.assertExchange(EXCHANGES.DEAD_LETTER, 'direct', { durable: true });

    connection.on('error', (err) => {
      logger.error('RabbitMQ connection error', { error: err.message });
      channel = null;
      connection = null;
    });

    connection.on('close', () => {
      logger.warn('RabbitMQ connection closed, will reconnect on next call');
      channel = null;
      connection = null;
    });

    logger.info('Connected to RabbitMQ and initialized exchanges');
    isConnecting = false;
    return { connection, channel };
  } catch (error) {
    isConnecting = false;
    logger.warn('RabbitMQ connection unavailable, running in decoupled mode', { error: error.message });
    return { connection: null, channel: null };
  }
};

/**
 * Publish an event to the domain topic exchange
 */
export const publishEvent = async (routingKey, payload) => {
  try {
    const { channel: ch } = await connectRabbitMQ();
    if (!ch) {
      logger.debug('RabbitMQ not connected, skipping event publish', { routingKey });
      return false;
    }

    const message = Buffer.from(JSON.stringify({
      eventId: crypto.randomUUID(),
      routingKey,
      timestamp: new Date().toISOString(),
      payload
    }));

    ch.publish(EXCHANGES.DOMAIN_EVENTS, routingKey, message, {
      persistent: true,
      contentType: 'application/json'
    });

    logger.debug('Published event', { routingKey });
    return true;
  } catch (err) {
    logger.error('Failed to publish event', { routingKey, error: err.message });
    return false;
  }
};

/**
 * Consume events from a queue bound to routing keys
 */
export const subscribeToEvents = async (queueName, routingKeys, onMessage) => {
  try {
    const { channel: ch } = await connectRabbitMQ();
    if (!ch) {
      logger.warn('RabbitMQ unavailable, skipping queue subscription', { queueName });
      return;
    }

    // Assert durable queue with dead letter exchange setup
    await ch.assertQueue(queueName, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': EXCHANGES.DEAD_LETTER,
        'x-dead-letter-routing-key': `${queueName}_dlq`
      }
    });

    // Bind all keys
    for (const key of routingKeys) {
      await ch.bindQueue(queueName, EXCHANGES.DOMAIN_EVENTS, key);
    }

    ch.prefetch(10);

    ch.consume(queueName, async (msg) => {
      if (!msg) return;
      try {
        const content = JSON.parse(msg.content.toString());
        await onMessage(content.routingKey, content.payload, content);
        ch.ack(msg);
      } catch (err) {
        logger.error('Error processing event message', { queueName, error: err.message });
        // Reject and don't requeue -> routes to Dead Letter Exchange
        ch.nack(msg, false, false);
      }
    });

    logger.info('Subscribed to queue', { queueName, routingKeys });
  } catch (err) {
    logger.error('Failed to subscribe to events', { queueName, error: err.message });
  }
};

