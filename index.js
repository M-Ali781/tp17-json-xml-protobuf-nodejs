const fs = require('node:fs');
const path = require('node:path');
const convert = require('xml-js');
const protobuf = require('protobufjs');

const outputDir = path.join(__dirname, 'output');
const employees = [
  { id: 1, name: 'Ali', salary: 9000 },
  { id: 2, name: 'Kamal', salary: 22000 },
  { id: 3, name: 'Amal', salary: 23000 },
];
const jsonObject = { employee: employees };
const xmlOptions = { compact: true, ignoreComment: true, spaces: 0 };
const EmployeeList = protobuf.loadSync(path.join(__dirname, 'employee.proto'))
  .lookupType('Employees');

function elapsedMs(start) {
  return Number(process.hrtime.bigint() - start) / 1e6;
}

function averageTime(iterations, operation) {
  const start = process.hrtime.bigint();
  for (let i = 0; i < iterations; i += 1) operation();
  return elapsedMs(start) / iterations;
}

function main() {
  const error = EmployeeList.verify(jsonObject);
  if (error) throw new Error(`Données incompatibles avec employee.proto : ${error}`);

  const jsonData = JSON.stringify(jsonObject);
  const xmlData = `<root>\n${convert.json2xml(jsonObject, xmlOptions)}\n</root>`;
  const message = EmployeeList.create(jsonObject);
  const protoData = EmployeeList.encode(message).finish();

  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, 'data.json'), jsonData, 'utf8');
  fs.writeFileSync(path.join(outputDir, 'data.xml'), xmlData, 'utf8');
  fs.writeFileSync(path.join(outputDir, 'data.proto'), protoData);

  const jsonDecoded = JSON.parse(jsonData);
  const xmlTree = JSON.parse(convert.xml2json(xmlData, { compact: true })).root;
  const xmlDecoded = {
    employee: (Array.isArray(xmlTree.employee) ? xmlTree.employee : [xmlTree.employee]).map((employee) => ({
      id: Number(employee.id._text),
      name: employee.name._text,
      salary: Number(employee.salary._text),
    })),
  };
  const protoDecoded = EmployeeList.toObject(EmployeeList.decode(protoData), {
    longs: String,
    enums: String,
    defaults: false,
  });

  const sameEmployees = (decoded) => JSON.stringify(decoded.employee) === JSON.stringify(employees);
  if (!sameEmployees(jsonDecoded) || !sameEmployees(xmlDecoded) || !sameEmployees(protoDecoded)) {
    throw new Error('La vérification de décodage a échoué.');
  }

  const sizes = {
    JSON: fs.statSync(path.join(outputDir, 'data.json')).size,
    XML: fs.statSync(path.join(outputDir, 'data.xml')).size,
    Protobuf: fs.statSync(path.join(outputDir, 'data.proto')).size,
  };

  const iterations = 10000;
  const timings = {
    iterations,
    unit: 'ms/op (moyenne)',
    JSON: {
      encode: averageTime(iterations, () => JSON.stringify(jsonObject)),
      decode: averageTime(iterations, () => JSON.parse(jsonData)),
    },
    XML: {
      encode: averageTime(iterations, () => convert.json2xml(jsonObject, xmlOptions)),
      decode: averageTime(iterations, () => convert.xml2json(xmlData, { compact: true })),
    },
    Protobuf: {
      encode: averageTime(iterations, () => EmployeeList.encode(message).finish()),
      decode: averageTime(iterations, () => EmployeeList.decode(protoData)),
    },
  };

  const report = {
    employees,
    sizesBytes: sizes,
    timings,
    decoded: {
      JSON: jsonDecoded,
      XML: xmlDecoded,
      Protobuf: protoDecoded,
    },
  };
  fs.writeFileSync(path.join(outputDir, 'comparison.json'), `${JSON.stringify(report, null, 2)}\n`);

  console.log('Tailles des fichiers :');
  for (const [format, bytes] of Object.entries(sizes)) {
    console.log(`  ${format.padEnd(8)} ${bytes} octets`);
  }
  console.log(`\nTemps moyen par opération (${iterations} itérations, ms/op) :`);
  for (const [format, result] of Object.entries(timings).filter(([key]) => key !== 'iterations' && key !== 'unit')) {
    console.log(`  ${format.padEnd(8)} encodage ${result.encode.toFixed(6)} | décodage ${result.decode.toFixed(6)}`);
  }
  console.log('\nDécodage vérifié pour les trois formats. Résultats enregistrés dans output/.');
}

main();
