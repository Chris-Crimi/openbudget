import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Upload, Shield, DollarSign, PieChart, TrendingUp, X, ArrowRight, Settings, Tag, Save, Hash, ArrowLeft, ChevronDown, ChevronRight } from 'lucide-react';

// --- Helper Components ---

const Card = ({ children, className = "" }) => (
  <div className={`bg-white rounded-xl border border-slate-200 shadow-sm ${className}`}>
    {children}
  </div>
);

const Button = ({ children, onClick, variant = "primary", className = "", disabled = false }) => {
  const baseStyle = "px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 active:scale-95",
    secondary: "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 active:scale-95",
    ghost: "text-slate-600 hover:bg-slate-100",
  };
  return (
    <button onClick={onClick} className={`${baseStyle} ${variants[variant]} ${className}`} disabled={disabled}>
      {children}
    </button>
  );
};

// --- Financial Constants ---
const ALL_CATEGORIES = {
    'Income': ['Income (Salary/Wages)', 'Other Income'],
    'Operating Expenses': ['Groceries', 'Dining', 'Transport', 'Entertainment', 'Housing Costs', 'Bills & Utilities', 'Debt Interest', 'Shopping/General', 'Health & Wellness', 'Pets', 'Uncategorized'],
    'Cash Flow & Debt': ['Investing', 'Debt Payment', 'Transfer (Ignored)'],
};

// Set of common, non-meaningful words to filter out before term counting (for Term Frequency analysis)
const STOP_WORDS = new Set([
  'THE', 'A', 'AN', 'OF', 'FOR', 'AND', 'OR', 'TO', 'IN', 'ON', 'AT', 'AS', 'IS', 'IT',
  'INC', 'LLC', 'CO', 'LTD', 'CORP', 'DBA', 'BY', 'WITH', 'FROM', 'VIA', 'WWW', 'COM', 'HTTP',
  'PAYMENT', 'DEBIT', 'CREDIT', 'FEE', 'CHARGE', 'TRANSACTION', 'ACH', 'EFT', 'REF', 'TRF', 
  'WEB', 'ORDER', 'PURCHASE', 'SALE', 'SERVICE', 'STORE', 'SHOP', 'TXN', 'CHECK', 'NUMBER',
  'DR', 'CR', 'CASH', 'DEPOSIT', 'WITHDRAWAL', 'AUTO', 'PAY', 'POS', 'CARD'
]);

// --- Transaction Modal Component ---

const TransactionModal = ({ isOpen, onClose, transactions, term }) => {
    if (!isOpen) return null;

    const formatAmount = (amount) => (
        <span className={amount < 0 ? 'text-red-600' : 'text-green-600'}>
            {amount.toLocaleString(undefined, { style: 'currency', currency: 'USD' })}
        </span>
    );
    
    // Sort transactions by date descending
    const sortedTransactions = transactions.sort((a, b) => b.dateObject.getTime() - a.dateObject.getTime());

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
                <div className="p-6 border-b flex justify-between items-center">
                    <h3 className="text-xl font-bold text-slate-900">
                        Review Transactions for "{term}"
                    </h3>
                    <Button variant="ghost" onClick={onClose} className="p-2">
                        <X size={20} />
                    </Button>
                </div>
                
                <div className="flex-1 overflow-y-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="sticky top-0 bg-slate-50 border-b z-10">
                            <tr>
                                <th className="p-3 font-semibold text-slate-600">Date</th>
                                <th className="p-3 font-semibold text-slate-600">Description</th>
                                <th className="p-3 text-right font-semibold text-slate-600">Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {sortedTransactions.map((t, index) => (
                                <tr key={index} className="border-b border-slate-100 last:border-b-0 hover:bg-slate-100">
                                    <td className="p-3 text-slate-500 whitespace-nowrap">{t.date}</td>
                                    <td className="p-3 text-slate-800">{t.description}</td>
                                    <td className="p-3 text-right font-mono whitespace-nowrap">{formatAmount(t.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                
                <div className="p-4 border-t text-center">
                    <p className="text-sm text-slate-600">Total {transactions.length} transactions containing the term "{term}".</p>
                </div>
            </Card>
        </div>
    );
};

// --- Custom SVG Charts (No external libs needed) ---

const SimplePieChart = ({ data }) => {
  // Filters data to only include expenses (positive values) for the chart
  const expenseData = data.filter(d => d.value > 0);
  const total = expenseData.reduce((acc, curr) => acc + curr.value, 0);
  
  let cumulativePercent = 0;
  
  const getCoordinatesForPercent = (percent) => {
    const x = Math.cos(2 * Math.PI * percent);
    const y = Math.sin(2 * Math.PI * percent);
    return [x, y];
  };

  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#64748b', '#06b6d4', '#65a30d', '#f472b6', '#a78bfa'];

  if (total === 0) return <div className="text-center text-slate-400 py-10">No expense data for chart.</div>;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-8">
      <div className="relative w-48 h-48 shrink-0">
        <svg viewBox="-1 -1 2 2" className="transform -rotate-90 w-full h-full">
          {expenseData.map((slice, i) => {
            const startPercent = cumulativePercent;
            const slicePercent = slice.value / total;
            cumulativePercent += slicePercent;
            
            const [startX, startY] = getCoordinatesForPercent(startPercent);
            const [endX, endY] = getCoordinatesForPercent(cumulativePercent);
            
            if (slicePercent > 0.99) {
               return <circle key={i} cx="0" cy="0" r="1" fill={colors[i % colors.length]} />;
            }

            const largeArcFlag = slicePercent > 0.5 ? 1 : 0;
            const pathData = `
              M 0 0
              L ${startX} ${startY}
              A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY}
              L 0 0
            `;
            return <path key={i} d={pathData} fill={colors[i % colors.length]} className="hover:opacity-90 transition-opacity" />;
          })}
        </svg>
      </div>
      <div className="flex-1 w-full space-y-2">
        {expenseData.map((slice, i) => (
          <div key={i} className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: colors[i % colors.length] }}></span>
              <span className="text-slate-700 font-medium truncate max-w-[120px]">{slice.name}</span>
            </div>
            <div className="flex items-center gap-4">
               <span className="text-slate-500">{((slice.value / total) * 100).toFixed(1)}%</span>
               <span className="font-mono text-slate-700 w-20 text-right">${slice.value.toFixed(2)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- Financial Summary Table Component ---

const formatCurrency = (value) => `$${Math.abs(value).toLocaleString(undefined, {minimumFractionDigits: 2})}`;

// Utility function to get the text color based on amount
const getTextColor = (amount, isCashFlow = false) => {
    if (amount > 0) return 'text-green-600';
    if (amount < 0) return isCashFlow ? 'text-red-600' : 'text-slate-900'; 
    return 'text-slate-500';
};

const FinancialSummaryTable = ({ breakdownData, summaryData, groupingFrequency }) => {
    // Sort keys chronologically 
    const sortedKeys = Object.keys(summaryData).filter(key => key !== 'Invalid Date').sort();
    
    // State to track expanded rows (Income, Expenses, Cash Flow)
    const [expandedRows, setExpandedRows] = useState({});

    if (sortedKeys.length === 0) {
        return <p className="p-4 text-slate-500">No valid dates found in transactions to generate summary data.</p>;
    }

    const toggleRow = (key) => {
        setExpandedRows(prev => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    // Function to format the key based on the selected frequency
    const formatGroupKey = (key, frequency) => {
        const [year, monthOrQuarter] = key.split('-');
        const shortYear = year.substring(2);

        if (frequency === 'year') {
            return year;
        } else if (frequency === 'quarter') {
            return `${monthOrQuarter} '${shortYear}`;
        } else { // month
            const date = new Date(year, monthOrQuarter - 1, 1);
            return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        }
    };

    // Define the top-level metrics (rows)
    const metrics = [
        { key: 'totalIncome', label: 'Income', isGroup: true, groupKey: 'Income', color: 'text-green-600' },
        { key: 'totalExpense', label: 'Operating Expenses', isGroup: true, groupKey: 'Operating Expenses', color: 'text-slate-900' },
        { key: 'NOI', label: 'Free Cash Flow (FCF)', isGroup: false, isFlow: false, color: 'text-blue-800' }, 
        { key: 'netCashFlowAdjustment', label: 'Investments/Debt Paydown', isGroup: true, groupKey: 'Cash Flow & Debt', isAbsolute: true, color: 'text-slate-900' },
        { key: 'netCash', label: 'Net Cash Position', isGroup: false, isFlow: true, color: 'text-green-800' },
    ];
    
    const renderDataRow = (label, dataKey, isGroup, isAbsolute, isFlow, color, isChild = false) => {
        
        // Skip rendering if this is a child row and the amount is zero across the board
        const isZeroRow = sortedKeys.every(key => Math.abs(breakdownData[dataKey]?.[key] || 0) === 0);
        if (isChild && isZeroRow) return null;

        return (
            <tr key={dataKey} className={`
                ${isChild ? 'bg-slate-50 border-b border-slate-100' : 'border-b border-slate-200 hover:bg-slate-50'}
            `}>
                {/* Metric Name */}
                <td className={`p-3 whitespace-nowrap sticky left-0 bg-white border-r 
                    ${isChild ? 'pl-8 font-normal text-slate-600 bg-slate-50' : `pl-5 font-bold ${color}`}
                `}>
                    {isGroup && (
                        <button 
                            onClick={() => toggleRow(dataKey)} 
                            className={`mr-2 transition-transform ${isChild ? 'hidden' : 'inline-block'}`}
                        >
                            {expandedRows[dataKey] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>
                    )}
                    {label}
                </td>

                {/* Data Cells (Time Period Values) */}
                {sortedKeys.map(key => {
                    const data = isChild ? breakdownData[dataKey] : summaryData[key];
                    let amount = data?.[dataKey] || 0; // Use detailed breakdown data if child, otherwise summary data

                    if (dataKey === 'NOI' && !isChild) amount = data.totalIncome - data.totalExpense;
                    
                    if (isAbsolute && dataKey === 'netCashFlowAdjustment' && !isChild) {
                        // The summary net cash flow adjustment is displayed as absolute value of the negative number
                        amount = Math.abs(amount);
                    }
                    if (isAbsolute && isChild && amount < 0) {
                        // Individual expense categories are displayed as positive absolute values
                         amount = Math.abs(amount);
                    }
                    
                    // Use getTextColor, specifically checking if this is the net cash flow row
                    const textColor = getTextColor(amount, isFlow);

                    return (
                        <td 
                            key={`${dataKey}-${key}`} 
                            className={`p-3 text-right font-mono whitespace-nowrap 
                                ${isChild ? 'text-slate-600' : `${textColor} ${isGroup || isFlow ? 'font-bold' : ''}`}
                            `}
                        >
                            {formatCurrency(amount)}
                        </td>
                    );
                })}
            </tr>
        );
    }

    return (
        <Card className="overflow-hidden lg:col-span-2">
            <h3 className="text-xl font-bold p-6 border-b text-slate-800">Financial Summary by {groupingFrequency.charAt(0).toUpperCase() + groupingFrequency.slice(1)}</h3>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-sm text-left">
                    <thead>
                        <tr className="bg-slate-100 text-slate-700 uppercase tracking-wider">
                            {/* Metric Column Header (always first) */}
                            <th className="p-3 pl-5 font-semibold sticky left-0 bg-slate-100 min-w-[200px]">Metric</th>
                            
                            {/* Time Period Column Headers */}
                            {sortedKeys.map(key => (
                                <th key={key} className="p-3 text-right font-semibold whitespace-nowrap">
                                    {formatGroupKey(key, groupingFrequency)}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {metrics.map(metric => (
                            <React.Fragment key={metric.key}>
                                {/* Render Main Group/Total Row */}
                                {renderDataRow(
                                    metric.label, 
                                    metric.key, 
                                    metric.isGroup, 
                                    metric.isAbsolute, 
                                    metric.isFlow, 
                                    metric.color
                                )}
                                
                                {/* Render Expanded Sub-Rows if expanded and is a group */}
                                {metric.isGroup && expandedRows[metric.key] && metric.groupKey && 
                                    ALL_CATEGORIES[metric.groupKey]
                                        .filter(cat => cat !== 'Uncategorized' && cat !== 'Transfer (Ignored)')
                                        .map(subCat => renderDataRow(
                                            subCat, 
                                            subCat, // Use category name as the data key for the breakdown data
                                            false, // Not a group
                                            (metric.groupKey === 'Operating Expenses' || metric.groupKey === 'Cash Flow & Debt'), // Sub-items in these groups should be absolute
                                            false, 
                                            '', 
                                            true // Is a child row
                                        ))
                                }
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>
        </Card>
    );
};


// --- Main App Component ---

export default function BudgetApp() {
  const [step, setStep] = useState('upload'); // upload, map, categorize, dashboard
  const [rawFile, setRawFile] = useState(null);
  const [csvPreview, setCsvPreview] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [columnMapping, setColumnMapping] = useState({ date: '', amount: '', description: '' });
  const [transactions, setTransactions] = useState([]);

  // NEW STATE: Grouping frequency for the dashboard
  const [groupingFrequency, setGroupingFrequency] = useState('month'); 

  // New State for Categorization Step
  const [userMappings, setUserMappings] = useState({});
  // Stores terms (single words) found from uncategorized descriptions
  const [highFrequencyUncategorizedTerms, setHighFrequencyUncategorizedTerms] = useState([]); 
  const [categorizerIndex, setCategorizerIndex] = useState(0);
  
  // Derived state for the currently displayed term
  const currentTermObject = highFrequencyUncategorizedTerms[categorizerIndex] || null;
  const currentTerm = currentTermObject ? currentTermObject.term : '';
  const currentTermCount = currentTermObject ? currentTermObject.count : 0;
  
  // State for temporary selection in the current step (no longer needed for hook error fix, but useful for highlight)
  const [selectedCategory, setSelectedCategory] = useState('');
  
  // NEW STATE for Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTransactions, setModalTransactions] = useState([]);


  // When the list of terms or the current term changes (via previous button or new list reload)
  useEffect(() => {
    // Reset selectedCategory to the currently mapped category for this term, or empty if unmapped
    setSelectedCategory(userMappings[currentTerm] || ''); 
  }, [currentTerm, userMappings, highFrequencyUncategorizedTerms]);


  // Helper function to navigate forward, skipping already categorized items
  const advanceIndex = (delta) => {
    let newIndex = categorizerIndex + delta;
    
    if (newIndex < highFrequencyUncategorizedTerms.length) {
        setCategorizerIndex(newIndex);
        // Reset selectedCategory is handled by the useEffect above
    } else {
        // If we skip the last one, we try to process the remaining data
        // If the remaining list is truly empty, processData will send us to the dashboard
        processData(); 
    }
  };
  
  // Helper function to navigate backward
  const retreatIndex = (delta) => {
      let newIndex = categorizerIndex - delta;
      
      // We don't skip when retreating, as the user wants to review a past choice
      if (newIndex >= 0) {
          setCategorizerIndex(newIndex);
          // Selected category is updated in the useEffect based on the new currentTerm
      }
  }

  // Helper function to normalize transaction description into a clean, capitalized string
  const getNormalizedKeyword = (desc) => {
    if (!desc) return '';
    const d = desc.toUpperCase();

    // 1. Remove numbers, times, dates, and common transaction noise (POS, DEBIT, CARD)
    let keyword = d
        .replace(/\d+/g, ' ')               // Remove all numbers (transaction IDs, store numbers)
        .replace(/[.,@#$%^&*-]+/g, ' ')     // Remove common symbols
        .replace(/\s+/g, ' ')               // Replace multiple spaces with a single space
        .trim();

    // 2. Simple truncation for very long keywords (can be adjusted)
    if (keyword.length > 30) {
      keyword = keyword.substring(0, 30).trim() + '...';
    }

    return keyword || '';
  };

  // Function to filter transactions based on the current term
  const getTransactionsForTerm = (term) => {
    if (!term) return [];
    
    const termUpper = term.toUpperCase();
    
    return transactions.filter(t => {
        // Apply normalization and check if the transaction description contains the term
        const cleanedDesc = getNormalizedKeyword(t.description);
        return cleanedDesc.includes(termUpper);
    });
  }

  // Advanced categorization logic: Checks user-defined term mappings first, then built-in rules.
  const categorizeTransaction = (desc, mappings) => {
    const d = desc.toLowerCase();
    
    // 1. Check User Mappings FIRST (based on high-frequency terms/tokens)
    const cleanedDesc = getNormalizedKeyword(desc);
    // CRITICAL CHANGE: Set minimum length filter to 4 characters here
    const tokens = cleanedDesc.split(' ').filter(token => token.length >= 4 && !STOP_WORDS.has(token));

    for (const token of tokens) {
        if (mappings[token]) {
            return mappings[token]; // Match found based on a single frequent term
        }
    }

    // 2. Built-in Rules (fall back to checking the full description)
    
    // Transfers, Investments, and Debt (Cash Flow)
    if (d.includes('brokerage') || d.includes('fidelity') || d.includes('vanguard') || d.includes('invest') || d.includes('401k')) return 'Investing';
    if (d.includes('loan payment') || d.includes('mortgage principal') || d.includes('debt principal')) return 'Debt Payment';
    if (d.includes('transfer to') || d.includes('transfer from') || d.includes('atm')) return 'Transfer (Ignored)'; 

    // Operating Expenses
    
    // Debt Interest
    if (d.includes('interest') || d.includes('finance charge') || d.includes('interest payment')) return 'Debt Interest';

    // Housing Costs (Mortgage, Rent, HOA only)
    if (d.includes('rent') || d.includes('mortgage') || d.includes('hoa') || d.includes('landlord')) return 'Housing Costs';
    
    // Bills & Utilities (Utility services)
    if (d.includes('utility') || d.includes('electric') || d.includes('water') || d.includes('internet') || d.includes('cell phone') || d.includes('phone bill')) return 'Bills & Utilities';

    // Standard Expenses
    if (d.includes('uber') || d.includes('lyft') || d.includes('gas') || d.includes('fuel')) return 'Transport';
    if (d.includes('grocery') || d.includes('market') || d.includes('kroger') || d.includes('whole foods')) return 'Groceries';
    if (d.includes('restaurant') || d.includes('burger') || d.includes('cafe') || d.includes('coffee') || d.includes('starbucks') || d.includes('takeout')) return 'Dining';
    if (d.includes('netflix') || d.includes('spotify') || d.includes('cinema') || d.includes('game') || d.includes('hulu')) return 'Entertainment';
    if (d.includes('amazon') || d.includes('target') || d.includes('walmart')) return 'Shopping/General';
    if (d.includes('doctor') || d.includes('pharmacy') || d.includes('hospital')) return 'Health & Wellness';
    if (d.includes('petco') || d.includes('veterinarian')) return 'Pets';
    
    // Income and catch-all
    if (d.includes('salary') || d.includes('paycheck') || d.includes('deposit')) return 'Income (Salary/Wages)';
    
    return 'Uncategorized';
  };

  // Helper function to parse a single line robustly
  const parseLine = (line) => {
     const result = [];
     let current = '';
     let inQuotes = false;
     for(let i=0; i<line.length; i++) {
         const char = line[i];
         if(char === '"') { inQuotes = !inQuotes; }
         else if(char === ',' && !inQuotes) {
             result.push(current.trim());
             current = '';
         } else {
             current += char;
         }
     }
     result.push(current.trim());
     return result;
  };


  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    // Promise to read and parse a single file
    const readFile = (file) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target.result;
        const lines = text.split('\n').map(line => line.trim()).filter(line => line);
        resolve(lines.map(parseLine));
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });

    // Read all files and process the data
    Promise.all(files.map(readFile)).then(allParsedData => {
      let allRawData = [];
      let firstHeaders = [];
      
      allParsedData.forEach((parsedLines, fileIndex) => {
        if (parsedLines.length > 0) {
          if (fileIndex === 0) {
            firstHeaders = parsedLines[0];
            allRawData = allRawData.concat(parsedLines.slice(1));
          } else {
            // Concatenate data rows, skipping header for subsequent files
            allRawData = allRawData.concat(parsedLines.slice(1));
          }
        }
      });

      if (firstHeaders.length > 0) {
        setHeaders(firstHeaders);
        setCsvPreview(allRawData.slice(0, 5)); 
        setRawFile(allRawData);
        
        // Auto-detect columns (only needs to run once based on the first file)
        const newMapping = { ...columnMapping };
        firstHeaders.forEach((h, i) => {
            const lower = h.toLowerCase();
            if(lower.includes('date') || lower.includes('time')) newMapping.date = i.toString();
            if(lower.includes('amount') || lower.includes('debit') || lower.includes('cost') || lower.includes('value')) newMapping.amount = i.toString();
            if(lower.includes('desc') || lower.includes('narration') || lower.includes('merchant') || lower.includes('details')) newMapping.description = i.toString();
        });
        setColumnMapping(newMapping);
        setStep('map');
      }
    }).catch(err => {
        console.error("Error reading files:", err);
    });
  };

  const processData = () => {
    if(!columnMapping.date || !columnMapping.amount || !columnMapping.description) {
        console.error("Error: Please map all columns first.");
        return;
    }
    
    // Map to hold unique uncategorized tokens and their counts
    const uncategorizedTermMap = {};

    const processed = rawFile.map((row, index) => {
        // Safe access
        const dateStr = row[parseInt(columnMapping.date)];
        const amountStr = row[parseInt(columnMapping.amount)];
        const descStr = row[parseInt(columnMapping.description)];

        if(!dateStr || !amountStr) return null;

        // Clean amount (remove $, commas, and potential spaces)
        let amount = parseFloat(amountStr.replace(/[$,\s]/g, ''));
        
        // Handle negative/positive logic
        if(amountStr.includes('(') && amount > 0) amount = -amount;
        if(amountStr.includes('DR') && amount > 0) amount = -amount;

        // --- Categorization using current mappings ---
        const category = categorizeTransaction(descStr || '', userMappings);
        
        // If uncategorized and an expense, track the individual tokens
        if (category === 'Uncategorized' && amount < 0) {
            const cleanedDesc = getNormalizedKeyword(descStr || ''); 
            // Split into tokens, filter out stop words, and enforce MIN LENGTH OF 4
            const tokens = cleanedDesc.split(' ')
                .filter(token => token.length >= 4 && !STOP_WORDS.has(token)); 

            tokens.forEach(token => {
                // Only count tokens not already in userMappings (i.e., terms we still need to map)
                if (!userMappings[token]) { 
                    uncategorizedTermMap[token] = (uncategorizedTermMap[token] || 0) + 1;
                }
            });
        }

        // --- Date Parsing and Formatting for Grouping ---
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) {
             const dateParts = dateStr.match(/(\d{1,4})[/-](\d{1,2})[/-](\d{2,4})/);
             if (dateParts) {
                 const d = new Date(dateStr);
                 if (!isNaN(d.getTime())) { date.setTime(d.getTime()); }
             }
        }

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const yearMonth = isNaN(date.getTime()) || year < 1900 || year > 2100 ? 'Invalid Date' : `${year}-${month}`;


        return {
            id: index,
            date: dateStr,
            amount: amount,
            description: descStr,
            category: category,
            type: amount < 0 ? 'expense' : 'income',
            dateObject: date, // Keep date object for flexible grouping
            yearMonth: yearMonth,
        };
    }).filter(t => t !== null && !isNaN(t.amount) && t.amount !== 0);

    setTransactions(processed);

    // Convert the map into an array of { term, count } objects
    const termsForMapping = Object.entries(uncategorizedTermMap)
        .map(([term, count]) => ({ term, count }))
        .sort((a, b) => b.count - a.count); // Sort by count descending

    if (termsForMapping.length > 0) {
        setHighFrequencyUncategorizedTerms(termsForMapping);
        // CRITICAL: Reset the index to 0 to target the new highest frequency term
        setCategorizerIndex(0); 
        setStep('categorize');
    } else {
        setStep('dashboard');
    }
  };
  
  // Helper to get the correct grouping key (YYYY, YYYY-Q#, YYYY-MM)
  const getGroupKey = (date, frequency) => {
    if (date === 'Invalid Date' || !date.getTime) return 'Invalid Date';
    
    const year = date.getFullYear();
    const month = date.getMonth() + 1; // 1-12
    
    if (frequency === 'year') {
        return `${year}`;
    }
    
    if (frequency === 'quarter') {
        const quarter = Math.floor((month - 1) / 3) + 1;
        return `${year}-Q${quarter}`;
    }
    
    // Default to month
    return `${year}-${String(month).padStart(2, '0')}`;
  };


  // --- Derived Data for Dashboard (Grouping and Aggregation) ---
  const stats = useMemo(() => {
    
    // Structure to hold aggregated data for each group (month, quarter, or year)
    const summaryData = {};
    const breakdownData = {}; // NEW: Category-level breakdown per period
    const overallCategories = { income: {}, expense: {}, cashFlow: {} };

    // Initialize breakdown data structure for all categories
    Object.values(ALL_CATEGORIES).forEach(group => {
        group.filter(cat => cat !== 'Uncategorized' && cat !== 'Transfer (Ignored)').forEach(cat => {
            breakdownData[cat] = {};
        });
    });
    
    transactions.forEach(t => {
      const { amount, category, dateObject } = t;
      const absAmount = Math.abs(amount);
      
      // Get the correct group key based on the selected frequency
      const groupKey = getGroupKey(dateObject, groupingFrequency);

      if (groupKey === 'Invalid Date') return;

      // 1. Initialize group data
      if (!summaryData[groupKey]) {
        summaryData[groupKey] = { totalIncome: 0, totalExpense: 0, netCashFlowAdjustment: 0 };
      }
      const groupData = summaryData[groupKey];
      
      // 2. Initialize category breakdown for this group key
      if (!breakdownData[category][groupKey]) {
           breakdownData[category][groupKey] = 0;
      }

      // 3. Transfers are ignored for final balance calculation
      if (category.includes('Transfer (Ignored)')) {
          return; 
      }
      
      // 4. Aggregate Group Data
      if (amount > 0) {
        groupData.totalIncome += amount;
        breakdownData[category][groupKey] += amount;
        overallCategories.income[category] = (overallCategories.income[category] || 0) + amount;
      } else {
        if (category === 'Investing' || category === 'Debt Payment') {
            // These are treated as cash flow adjustments (below the line)
            groupData.netCashFlowAdjustment += amount; // Amount is negative here
            breakdownData[category][groupKey] += amount; // Amount is negative here
            overallCategories.cashFlow[category] = (overallCategories.cashFlow[category] || 0) + absAmount;
        } else {
            // All other negative amounts (Operating Expenses, including Debt Interest)
            groupData.totalExpense += absAmount;
            breakdownData[category][groupKey] += absAmount; // Storing as absolute for expense breakdown
            overallCategories.expense[category] = (overallCategories.expense[category] || 0) + absAmount;
        }
      }
    });

    // 5. Final group calculations (FCF and Net Cash)
    Object.keys(summaryData).forEach(key => {
        const data = summaryData[key];
        data.NOI = data.totalIncome - data.totalExpense; // NOI renamed to FCF in display
        data.netCash = data.NOI + data.netCashFlowAdjustment;
    });

    const expenseChartData = Object.entries(overallCategories.expense).map(([name, value]) => ({ name, value }));

    return { 
        summaryData,
        breakdownData,
        expenseChartData,
    };
  }, [transactions, groupingFrequency]);


  // Handles categorization and immediate full re-processing
  const handleCategorizeAndAdvance = (category) => {
      if (!currentTerm) return;
      
      // 1. Update persistent user mappings (Key is the TERM/TOKEN)
      const newMappings = { ...userMappings, [currentTerm]: category };
      setUserMappings(newMappings);
      setSelectedCategory(category); // Update selection state for visual feedback

      // 2. CRITICAL: Re-run the full processing pipeline to re-categorize and rebuild the list of terms.
      // This is necessary because mapping a term affects many transactions, changing the list of uncategorized terms.
      setTimeout(() => {
          processData(); 
      }, 0); 
  };
  
  // Handlers for the Modal
  const openModal = () => {
    const termTransactions = getTransactionsForTerm(currentTerm);
    setModalTransactions(termTransactions);
    setIsModalOpen(true);
  }

  const closeModal = () => {
    setIsModalOpen(false);
    setModalTransactions([]);
  }


  // --- Render Steps ---

  const renderUpload = () => (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center max-w-lg mx-auto p-6">
      <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-6">
        <Upload size={32} />
      </div>
      <h2 className="text-3xl font-bold text-slate-900 mb-4">Import Your Bank Data</h2>
      <p className="text-slate-600 mb-8 text-lg">
        Select **multiple** CSV files from different accounts. We will combine and analyze them for a full view.
      </p>
      
      <div className="relative group w-full">
        <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl blur opacity-25 group-hover:opacity-50 transition duration-200"></div>
        <div className="relative bg-white rounded-xl p-8 border-2 border-dashed border-slate-300 hover:border-blue-500 transition-colors cursor-pointer">
            <input 
                type="file" 
                accept=".csv"
                onChange={handleFileUpload}
                multiple // Allows multiple file selection
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="space-y-2">
                <span className="text-blue-600 font-medium">Click to upload multiple files</span>
                <span className="text-slate-400"> or drag and drop CSVs here</span>
            </div>
        </div>
      </div>

      <div className="mt-8 flex items-center gap-2 text-sm text-slate-500 bg-slate-50 px-4 py-2 rounded-full border border-slate-200">
        <Shield size={14} className="text-green-600"/>
        <span>Your data never leaves this browser. 100% Private.</span>
      </div>
    </div>
  );

  const renderMapping = () => (
    <div className="max-w-2xl mx-auto py-10 px-4">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900">Map Your Columns</h2>
        <p className="text-slate-600">Map the column headers from your **first file** to the required fields. This map will be used for all files.</p>
      </div>

      <Card className="space-y-6 p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
             <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Date Column</label>
                <select 
                    value={columnMapping.date} 
                    onChange={e => setColumnMapping({...columnMapping, date: e.target.value})}
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                    <option value="">Select Column...</option>
                    {headers.map((h, i) => <option key={i} value={i}>{h}</option>)}
                </select>
            </div>
            <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Description Column</label>
                <select 
                    value={columnMapping.description} 
                    onChange={e => setColumnMapping({...columnMapping, description: e.target.value})}
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                    <option value="">Select Column...</option>
                    {headers.map((h, i) => <option key={i} value={i}>{h}</option>)}
                </select>
            </div>
            <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">Amount Column</label>
                <select 
                    value={columnMapping.amount} 
                    onChange={e => setColumnMapping({...columnMapping, amount: e.target.value})}
                    className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                    <option value="">Select Column...</option>
                    {headers.map((h, i) => <option key={i} value={i}>{h}</option>)}
                </select>
            </div>
        </div>

        <div className="mt-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Preview Data (First 5 Rows)</h3>
            <div className="overflow-x-auto border rounded-lg">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-600">
                        <tr>
                            {headers.map((h, i) => (
                                <th key={i} className={`p-3 whitespace-nowrap ${
                                    Object.values(columnMapping).includes(i.toString()) ? 'bg-blue-50 text-blue-700' : ''
                                }`}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {csvPreview.map((row, idx) => (
                            <tr key={idx} className="border-t border-slate-100">
                                {row.map((cell, cellIdx) => (
                                    <td key={cellIdx} className="p-3 whitespace-nowrap text-slate-600 max-w-[200px] truncate">{cell}</td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>

        <div className="pt-4 flex justify-between">
            <Button variant="ghost" onClick={() => setStep('upload')}>Back to Upload</Button>
            <Button onClick={processData}>
                Check Transactions <ArrowRight size={16} />
            </Button>
        </div>
      </Card>
    </div>
  );
  
  const renderCategorizer = () => {
    
    // Total uncategorized terms found initially
    const totalTerms = highFrequencyUncategorizedTerms.length;
    const isCompleted = totalTerms === 0 || categorizerIndex >= totalTerms;
    
    // Determine the category for the current term (either mapped or pending)
    const currentCategory = userMappings[currentTerm] || selectedCategory;

    // Logic to categorize and advance/retreat
    const handleCategoryClick = (category) => {
        // Automatically save the mapping and advance
        handleCategorizeAndAdvance(category);
    };

    if (isCompleted) {
        // Re-run processData one last time to ensure dashboard data is up to date
        setTimeout(() => processData(), 0); 
        return (
            <div className="max-w-4xl mx-auto py-10 px-4">
                 <Card className="text-center p-12 space-y-4">
                    <div className="text-green-600 text-6xl">✓</div>
                    <h2 className="text-2xl font-bold text-slate-900">Categorization Complete!</h2>
                    <p className="text-slate-600">All terms have been mapped. Proceeding to dashboard...</p>
                    <Button onClick={() => setStep('dashboard')} className="mt-4">
                        Go to Dashboard <ArrowRight size={16} />
                    </Button>
                </Card>
            </div>
        );
    }
    
    return (
        <div className="max-w-4xl mx-auto py-10 px-4">
            <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-900">Categorize Transaction Terms</h2>
                <p className="text-slate-600">Map the repeating **high-frequency terms** to a financial category. We'll automatically save and advance.</p>
            </div>

            <Card className="p-6 space-y-6">
                <div className="flex items-center justify-between border-b pb-4">
                    <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                        <Tag size={20} className="text-blue-500"/> Mapping ({categorizerIndex + 1} of {totalTerms})
                    </h3>
                    <Button 
                        onClick={() => setStep('dashboard')}
                        variant="secondary"
                    >
                        Review Dashboard
                    </Button>
                </div>
                
                <div className="space-y-6">
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-slate-700">Current Term (High Frequency)</label>
                        <div className="flex items-center justify-between bg-slate-50 text-xl p-3 font-mono rounded-lg border border-slate-300">
                            <span className="text-slate-900 font-bold">{currentTerm}</span>
                            
                            {/* NEW: Clickable Count to open modal */}
                            <button 
                                onClick={openModal}
                                className="text-sm font-medium text-slate-600 flex items-center gap-1 hover:text-blue-600 transition-colors"
                            >
                                <Hash size={16} className="text-blue-500"/>
                                {currentTermCount} transactions contain this term
                            </button>
                        </div>
                        <p className="text-xs text-slate-500">Assigning a category to this term will categorize all {currentTermCount} transactions that contain it. Click the count to review.</p>
                    </div>

                    {/* START: Category Buttons UI Replacement */}
                    <div className="space-y-4">
                        <label className="block text-sm font-medium text-slate-700">Select Category to Save & Advance</label>
                        {Object.entries(ALL_CATEGORIES).map(([group, categories]) => (
                            <div key={group} className="p-3 border border-slate-200 rounded-xl bg-slate-50 shadow-inner">
                                <h4 className="text-xs font-semibold uppercase text-slate-500 mb-3">{group}</h4>
                                <div className="flex flex-wrap gap-2">
                                    {categories.filter(c => c !== 'Uncategorized' && c !== 'Transfer (Ignored)').map(cat => (
                                        <button
                                            key={cat}
                                            onClick={() => handleCategoryClick(cat)}
                                            className={`
                                                px-4 py-2 text-sm rounded-lg transition-all duration-150 ease-in-out
                                                ${currentCategory === cat 
                                                    ? 'bg-blue-600 text-white font-bold shadow-lg shadow-blue-500/50 ring-2 ring-blue-300' 
                                                    : 'bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-600 border border-slate-300'
                                                }
                                            `}
                                        >
                                            {cat}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                    {/* END: Category Buttons UI Replacement */}

                    {/* Navigation Controls */}
                    <div className="pt-4 flex justify-between">
                        <Button 
                            onClick={() => retreatIndex(1)}
                            variant="secondary"
                            disabled={categorizerIndex === 0}
                        >
                            <ArrowLeft size={16} /> Previous
                        </Button>
                        <Button 
                            onClick={() => advanceIndex(1)} 
                            variant="secondary"
                            // Disabled if this is the last item AND it hasn't been mapped yet
                            disabled={categorizerIndex >= totalTerms - 1 && !userMappings[currentTerm]} 
                        >
                            Skip <ArrowRight size={16} />
                        </Button>
                    </div>
                </div>
            </Card>
            
            {/* Transaction Review Modal */}
            <TransactionModal 
                isOpen={isModalOpen} 
                onClose={closeModal} 
                transactions={modalTransactions} 
                term={currentTerm}
            />
        </div>
    );
  };


  const renderDashboard = () => (
    <div className="max-w-6xl mx-auto py-8 px-4 space-y-8">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
            <h2 className="text-2xl font-bold text-slate-900">Financial Overview</h2>
            <p className="text-slate-500 text-sm">Based on {transactions.length} combined transactions</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 items-center">
            {/* Grouping Selector */}
            <div className="flex space-x-1 p-1 bg-white border border-slate-200 rounded-lg">
                <button
                    onClick={() => setGroupingFrequency('month')}
                    className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${groupingFrequency === 'month' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                    Monthly
                </button>
                <button
                    onClick={() => setGroupingFrequency('quarter')}
                    className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${groupingFrequency === 'quarter' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                    Quarterly
                </button>
                <button
                    onClick={() => setGroupingFrequency('year')}
                    className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${groupingFrequency === 'year' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                    Yearly
                </button>
            </div>
            
            <Button variant="secondary" onClick={() => setStep('upload')}>
                Upload New Files
            </Button>
        </div>
      </div>

      {/* NEW STACKED LAYOUT: Financial Table first, then Charts/Tips */}
      
      {/* 1. Financial Summary Table (Full Width) */}
      <FinancialSummaryTable 
          summaryData={stats.summaryData} 
          breakdownData={stats.breakdownData} // Pass the detailed breakdown data
          groupingFrequency={groupingFrequency} 
      />

      {/* 2. Visualization and Tips Grid (Below the table) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Expense Breakdown Chart (span 2 columns for visibility) */}
        <Card className="p-6 lg:col-span-2">
            <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                <PieChart size={20} className="text-slate-400"/> Overall Operating Expense Breakdown
            </h3>
            <SimplePieChart data={stats.expenseChartData} />
        </Card>

        {/* Quick Tips (The last column) */}
        <Card className="p-6">
            <h3 className="font-bold text-slate-800 mb-4">Quick Tips</h3>
            <ul className="space-y-3">
                <li className="flex gap-3 items-start text-sm text-slate-600">
                    <span className="text-green-500 font-bold">✓</span>
                    **Free Cash Flow (FCF)** is your cash flow before saving/investing.
                </li>
                <li className="flex gap-3 items-start text-sm text-slate-600">
                    <span className="text-green-500 font-bold">✓</span>
                    The **Categorizer** step now groups by high-frequency *terms* for faster mapping.
                </li>
                <li className="flex gap-3 items-start text-sm text-slate-600">
                    <span className="text-green-500 font-bold">✓</span>
                    Any month showing "Invalid Date" means its transactions could not be parsed.
                </li>
            </ul>
         </Card>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8 font-sans selection:bg-blue-100">
      {/* Top Navigation */}
      <header className="bg-white rounded-xl border border-slate-200 sticky top-4 z-50 shadow-md">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
                    <DollarSign size={20} strokeWidth={3} />
                </div>
                <span className="font-bold text-xl text-slate-900 tracking-tight">PrivateBudget</span>
            </div>
            <div className="flex items-center gap-4">
                 <span className="text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full hidden sm:block">
                    Client-Side Only • No Server
                 </span>
                 <a href="#" className="text-slate-400 hover:text-slate-600 transition-colors">
                    <Settings size={20} />
                 </a>
            </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mt-4 animate-in fade-in duration-500 slide-in-from-bottom-4">
        {step === 'upload' && renderUpload()}
        {step === 'map' && renderMapping()}
        {step === 'categorize' && renderCategorizer()}
        {step === 'dashboard' && renderDashboard()}
      </main>
    </div>
  );
}
