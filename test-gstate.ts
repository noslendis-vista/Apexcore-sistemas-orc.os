import { jsPDF } from 'jspdf';
const doc = new jsPDF();
try {
  doc.setGState(new (doc as any).GState({opacity: 0.1}));
  console.log("Success with doc.GState");
} catch (e) {
  try {
    doc.setGState(doc.GState({opacity: 0.1}));
    console.log("Success with doc.GState()");
  } catch (err) {
    console.log("Failed all", err);
  }
}
