const fs = require('fs');
const millsJson = fs.readFileSync('mills.json', 'utf8');

const fileContent = `export interface RiceMill {
  id: string;
  name: string;
  owner: string;
  phone?: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
  capacity?: string;
  type: "auto" | "semi-auto" | "manual";
  notes?: string;
  priority: "high" | "medium" | "low";
}

// User's provided default location if geolocation fails
export const DEFAULT_STARTING_LOCATION = {
  lat: 24.6873408776257,
  lng: 90.59403911140005,
  name: "আমার বর্তমান অবস্থান",
  address: "Mymensingh",
};

export const INITIAL_MILLS: RiceMill[] = ${millsJson};
`;

fs.writeFileSync('app/data/mills.ts', fileContent, 'utf8');
console.log('Successfully updated app/data/mills.ts');
