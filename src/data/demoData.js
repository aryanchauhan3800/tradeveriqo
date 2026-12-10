const initialTrades = [
  { id:"TRD-1024", counterparty:"Apex Securities", instrument:"ABC Ltd.", type:"Equity", quantity:"1,000", price:"₹251.00", brokerPrice:"₹250.00", date:"05 Nov 2026", status:"Unmatched", risk:"High", issue:"Price mismatch" },
  { id:"TRD-1023", counterparty:"Northstar Capital", instrument:"HDFC Bank", type:"Equity", quantity:"500", price:"₹1,684.50", brokerPrice:"₹1,684.50", date:"05 Nov 2026", status:"Matched", risk:"Low", issue:"—" },
  { id:"TRD-1022", counterparty:"Meridian Markets", instrument:"Reliance Industries", type:"Equity", quantity:"250", price:"₹1,492.00", brokerPrice:"₹1,492.00", date:"06 Nov 2026", status:"Matched", risk:"Low", issue:"—" },
  { id:"TRD-1021", counterparty:"Apex Securities", instrument:"INFY", type:"Equity", quantity:"800", price:"₹1,712.00", brokerPrice:"₹1,712.00", date:"06 Nov 2026", status:"Pending", risk:"Medium", issue:"Awaiting confirmation" },
  { id:"TRD-1020", counterparty:"BluePeak Financial", instrument:"NIFTY 50 FUT", type:"Derivative", quantity:"75", price:"₹24,350.00", brokerPrice:"₹24,350.00", date:"07 Nov 2026", status:"Matched", risk:"Low", issue:"—" },
  { id:"TRD-1019", counterparty:"Meridian Markets", instrument:"TCS", type:"Equity", quantity:"120", price:"₹3,842.00", brokerPrice:"₹3,841.00", date:"07 Nov 2026", status:"Unmatched", risk:"Medium", issue:"Price mismatch" },
  { id:"TRD-1018", counterparty:"Northstar Capital", instrument:"ICICI Bank", type:"Equity", quantity:"400", price:"₹1,245.00", brokerPrice:"₹1,245.00", date:"08 Nov 2026", status:"Matched", risk:"Low", issue:"—" }
];
const initialExceptions = [
  { id:"EXC-2081", trade:"TRD-1024", counterparty:"Apex Securities", issue:"Price discrepancy", detail:"Broker confirmation shows ₹250.00 while internal OMS records ₹251.00.", priority:"High", status:"Open", age:"12 min ago", amount:"₹1,000.00" },
  { id:"EXC-2079", trade:"TRD-1019", counterparty:"Meridian Markets", issue:"Price discrepancy", detail:"Broker price differs by ₹1.00 per share.", priority:"Medium", status:"Investigating", age:"48 min ago", amount:"₹120.00" },
  { id:"EXC-2076", trade:"TRD-1015", counterparty:"BluePeak Financial", issue:"Settlement date mismatch", detail:"Confirmation date differs from the internal settlement instruction.", priority:"Medium", status:"Open", age:"2 hours ago", amount:"—" }
];
const volumeData = [
  {day:"Mon",matched:48,exceptions:8},{day:"Tue",matched:55,exceptions:6},
  {day:"Wed",matched:43,exceptions:11},{day:"Thu",matched:67,exceptions:7},
  {day:"Fri",matched:59,exceptions:5},{day:"Sat",matched:72,exceptions:4},
  {day:"Sun",matched:64,exceptions:6}
];

export { initialTrades, initialExceptions, volumeData };
