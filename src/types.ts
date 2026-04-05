export interface Product {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  lastUpdated: string;
}

export interface Transaction {
  id: string;
  type: 'ADD' | 'SELL';
  productName: string;
  quantity: number;
  timestamp: string;
  originalDialect?: string;
  standardBangla?: string;
}

export type Dialect = 'Dhaka' | 'Chattogram' | 'Sylhet' | 'Noakhali' | 'Barishal' | 'Rangpur' | 'Rajshahi' | 'Mymensingh' | 'Standard';
