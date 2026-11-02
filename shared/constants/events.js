export const EVENTS = {
  USER_REGISTERED: 'user.registered',
  USER_UPDATED: 'user.updated',
  USER_DELETED: 'user.deleted',

  EXPENSE_CREATED: 'expense.created',
  EXPENSE_UPDATED: 'expense.updated',
  EXPENSE_DELETED: 'expense.deleted',
  ALL_EXPENSES_DELETED: 'expense.all_deleted',

  INCOME_CREATED: 'income.created',
  INCOME_UPDATED: 'income.updated',
  INCOME_DELETED: 'income.deleted',

  BUDGET_CREATED: 'budget.created',
  BUDGET_UPDATED: 'budget.updated',
  BUDGET_DELETED: 'budget.deleted',
  BUDGET_EXCEEDED: 'budget.exceeded',

  GOAL_CREATED: 'goal.created',
  GOAL_UPDATED: 'goal.updated',
  GOAL_COMPLETED: 'goal.completed',

  ACHIEVEMENT_UNLOCKED: 'achievement.unlocked',

  RECEIPT_PROCESSING_REQUESTED: 'receipt.processing_requested',
  RECEIPT_PROCESSED: 'receipt.processed',

  NOTIFICATION_SEND: 'notification.send'
};

export const QUEUES = {
  ANALYTICS_EVENTS: 'analytics_events_queue',
  BUDGET_EVENTS: 'budget_events_queue',
  ACHIEVEMENT_EVENTS: 'achievement_events_queue',
  NOTIFICATION_EVENTS: 'notification_events_queue',
  OCR_PROCESSING: 'ocr_processing_queue',
  OCR_RESULTS: 'ocr_results_queue'
};

export const EXCHANGES = {
  DOMAIN_EVENTS: 'expense_tracker_events',
  DEAD_LETTER: 'expense_tracker_dlx'
};

