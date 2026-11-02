import axios from 'axios';
import { Parser } from 'json2csv';
import PDFDocument from 'pdfkit';
import { config } from '../config/env.js';

export const exportExpenses = async (req, res, next) => {
  try {
    const { format = 'csv', startDate, endDate } = req.query;
    const resp = await axios.get(`${config.services.expense}/expenses/filter`, {
      params: { startDate, endDate },
      headers: { 'x-user-id': req.userId, Authorization: req.headers['authorization'] },
      timeout: 5000
    });

    const expenses = resp.data || [];
    if (expenses.length === 0) return res.status(404).json({ error: 'No expenses found' });

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=expenses.json');
      return res.json(expenses);
    }

    const formattedData = expenses.map(exp => ({
      Date: new Date(exp.date).toLocaleDateString(),
      Category: exp.category,
      Amount: exp.amount,
      Description: exp.description || '',
      PaymentMode: exp.paymentMode || '',
      Tags: (exp.tags || []).join(', ')
    }));

    const parser = new Parser();
    const csv = parser.parse(formattedData);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=expenses.csv');
    res.send(csv);
  } catch (error) {
    next(error);
  }
};

export const exportIncome = async (req, res, next) => {
  try {
    const { format = 'csv', startDate, endDate } = req.query;
    const resp = await axios.get(`${config.services.income}/income`, {
      params: { limit: 5000, startDate, endDate },
      headers: { 'x-user-id': req.userId, Authorization: req.headers['authorization'] },
      timeout: 5000
    });

    const income = resp.data?.data || resp.data || [];
    if (income.length === 0) return res.status(404).json({ error: 'No income records found' });

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=income.json');
      return res.json(income);
    }

    const formattedData = income.map(inc => ({
      Date: new Date(inc.date).toLocaleDateString(),
      Source: inc.source,
      Amount: inc.amount,
      Description: inc.description || ''
    }));

    const parser = new Parser();
    const csv = parser.parse(formattedData);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=income.csv');
    res.send(csv);
  } catch (error) {
    next(error);
  }
};

export const exportAllJson = async (req, res, next) => {
  try {
    const headers = { 'x-user-id': req.userId, Authorization: req.headers['authorization'] };
    const [expRes, incRes, budRes, goalRes] = await Promise.allSettled([
      axios.get(`${config.services.expense}/expenses/filter`, { headers, timeout: 5000 }),
      axios.get(`${config.services.income}/income`, { params: { limit: 5000 }, headers, timeout: 5000 }),
      axios.get(`${config.services.budget}/budgets`, { headers, timeout: 5000 }),
      axios.get(`${config.services.goals}/goals`, { headers, timeout: 5000 })
    ]);

    const exportPayload = {
      exportedAt: new Date().toISOString(),
      expenses: expRes.status === 'fulfilled' ? expRes.value.data : [],
      income: incRes.status === 'fulfilled' ? (incRes.value.data?.data || incRes.value.data) : [],
      budgets: budRes.status === 'fulfilled' ? budRes.value.data?.budgets : [],
      goals: goalRes.status === 'fulfilled' ? goalRes.value.data?.goals : []
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=smart-expense-all-data.json');
    res.json(exportPayload);
  } catch (error) {
    next(error);
  }
};

export const exportAllCsv = async (req, res, next) => {
  try {
    const headers = { 'x-user-id': req.userId, Authorization: req.headers['authorization'] };
    const [expRes, incRes] = await Promise.allSettled([
      axios.get(`${config.services.expense}/expenses/filter`, { headers, timeout: 5000 }),
      axios.get(`${config.services.income}/income`, { params: { limit: 5000 }, headers, timeout: 5000 })
    ]);

    const expenses = expRes.status === 'fulfilled' ? expRes.value.data : [];
    const income = incRes.status === 'fulfilled' ? (incRes.value.data?.data || incRes.value.data) : [];

    let csvContent = '--- EXPENSES ---\n';
    if (expenses.length > 0) {
      csvContent += new Parser().parse(expenses.map(e => ({ Date: new Date(e.date).toLocaleDateString(), Category: e.category, Amount: e.amount, Description: e.description || '' }))) + '\n\n';
    }
    csvContent += '--- INCOME ---\n';
    if (income.length > 0) {
      csvContent += new Parser().parse(income.map(i => ({ Date: new Date(i.date).toLocaleDateString(), Source: i.source, Amount: i.amount, Description: i.description || '' }))) + '\n';
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=smart-expense-complete.csv');
    res.send(csvContent);
  } catch (error) {
    next(error);
  }
};

export const generatePdfReport = async (req, res, next) => {
  try {
    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=financial-report.pdf');
    doc.pipe(res);

    doc.fontSize(20).text('Smart Expense Tracker - Financial Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Generated: ${new Date().toLocaleDateString()}`);
    doc.text(`User ID: ${req.userId}`);
    doc.moveDown();
    doc.text('Your financial microservices platform is operational.');
    doc.end();
  } catch (error) {
    next(error);
  }
};

