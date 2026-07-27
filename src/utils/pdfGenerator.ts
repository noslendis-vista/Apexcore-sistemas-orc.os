import { jsPDF } from 'jspdf';
import qrcode from 'qrcode-generator';
import { CompanySettings, Cliente, Orcamento, OrcamentoItem } from '../types';

// Formata data ISO para DD/MM/AAAA
function formatarData(dataIso: string): string {
  try {
    const data = new Date(dataIso);
    if (isNaN(data.getTime())) return '';
    const dia = String(data.getDate()).padStart(2, '0');
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const ano = data.getFullYear();
    return `${dia}/${mes}/${ano}`;
  } catch (e) {
    return dataIso;
  }
}

// Formata valor número para Real R$
function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

// Analisa os bytes de um Base64 de imagem PNG ou JPEG para extrair suas dimensões naturais de forma síncrona
function getImageDimensionsFromBase64(base64Str: string): { width: number; height: number } | null {
  if (!base64Str || typeof base64Str !== 'string') return null;
  try {
    const parts = base64Str.split(',');
    const b64Data = parts.length > 1 ? parts[1] : parts[0];
    const binaryString = atob(b64Data);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    // Identifica assinatura de PNG
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
      const width = (bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19];
      const height = (bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23];
      if (width > 0 && height > 0) {
        return { width, height };
      }
    }

    // Identifica assinatura de JPEG
    if (bytes[0] === 0xff && bytes[1] === 0xd8) {
      let i = 2;
      while (i < len - 8) {
        if (bytes[i] === 0xff) {
          const marker = bytes[i + 1];
          if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
            const h = (bytes[i + 5] << 8) | bytes[i + 6];
            const w = (bytes[i + 7] << 8) | bytes[i + 8];
            if (h > 0 && w > 0) {
              return { width: w, height: h };
            }
          }
          const size = (bytes[i + 2] << 8) | bytes[i + 3];
          i += 2 + size;
        } else {
          i++;
        }
      }
    }
  } catch (e) {
    console.warn("Erro ao ler as dimensões da imagem Base64 do logo:", e);
  }
  return null;
}

export function obterOrcamentoPDF(
  orcamento: Orcamento,
  empresa: CompanySettings
): jsPDF {
  // Inicializa o jsPDF no formato A4, unidade milímetros (mm)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Dimensões A4: 210mm x 297mm
  const marginX = 15;
  const pageHeight = 297;
  const pageWidth = 210;
  const contentWidth = pageWidth - (marginX * 2); // 180mm

  let currentY = 15;

  // Função auxiliar para evitar corte de página e criar nova página se ultrapassar limite
  function checkSpace(neededHeight: number): void {
    if (currentY + neededHeight > pageHeight - 15) {
      doc.addPage();
      currentY = 15;
      drawPageHeader();
    }
  }

  // Desenha o cabeçalho de página padrão (útil para multi-páginas)
  function drawPageHeader() {
    // Adiciona a marca d'água opaca
    if (empresa.logo && empresa.logo.trim() !== '' && !empresa.logoDesabilitada) {
      try {
        const isPng = /image\/png/i.test(empresa.logo);
        const format = isPng ? 'PNG' : 'JPEG';
        doc.setGState(new (doc as any).GState({ opacity: 0.03 }));
        
        let watermarkWidth = 169.2;
        let watermarkHeight = 102.35;
        const dims = getImageDimensionsFromBase64(empresa.logo);
        if (dims) {
          const { width, height } = dims;
          const ratio = width / height;
          const maxW = 169.2;
          const maxH = 102.35;
          if (ratio > maxW / maxH) {
            watermarkWidth = maxW;
            watermarkHeight = maxW / ratio;
          } else {
            watermarkHeight = maxH;
            watermarkWidth = maxH * ratio;
          }
        }

        const watermarkX = (pageWidth - watermarkWidth) / 2;
        const watermarkY = (pageHeight - watermarkHeight) / 2;
        doc.addImage(empresa.logo, format, watermarkX, watermarkY, watermarkWidth, watermarkHeight);
        doc.setGState(new (doc as any).GState({ opacity: 1.0 }));
      } catch (e) {
        console.warn("Erro ao adicionar marca d'água: ", e);
      }
    }

    // Linha decorativa no topo (azul institucional)
    doc.setFillColor(14, 165, 233); // Sky Blue (#0ea5e9)
    doc.rect(marginX, currentY, contentWidth, 1.5, 'F');
    currentY += 4;
  }

  // 1. TOPO & EMITENTE (Cabeçalho principal)
  // Adiciona a primeira linha decorativa
  drawPageHeader();

  let logoWidth = 55.413;
  let logoHeight = 33.498;
  const boxX = 145;
  let textStartX = marginX;

  // Verifica se existe logo
  if (empresa.logo && empresa.logo.trim() !== '' && !empresa.logoDesabilitada) {
    try {
      const dims = getImageDimensionsFromBase64(empresa.logo);
      if (dims) {
        const { width, height } = dims;
        const ratio = width / height;
        const maxW = 55.413;
        const maxH = 33.498;
        if (ratio > maxW / maxH) {
          logoWidth = maxW;
          logoHeight = maxW / ratio;
        } else {
          logoHeight = maxH;
          logoWidth = maxH * ratio;
        }
      }

      // Adiciona o logo da empresa (base64)
      const isPng = /image\/png/i.test(empresa.logo);
      const format = isPng ? 'PNG' : 'JPEG';
      doc.addImage(empresa.logo, format, marginX, currentY, logoWidth, logoHeight);
      textStartX = marginX + logoWidth + 6; // Desloca texto do emitente para a direita
    } catch (e) {
      console.error('Erro ao processar imagem do logo em PDF:', e);
      // Fallback se falhar
      textStartX = marginX;
    }
  }

  // Bloco Emitter à esquerda
  const maxTextWidth = boxX - textStartX - 4;
  doc.setTextColor(30, 41, 59); // Slate 800
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(14);
  const emitenteNome = empresa.nomeFantasia || 'Sua Empresa / Emitente';
  
  const nameLines = doc.splitTextToSize(emitenteNome, maxTextWidth);
  let nameY = currentY + 4;
  nameLines.forEach((line: string) => {
    doc.text(line, textStartX, nameY);
    nameY += 4.5;
  });

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105); // Slate 600
  
  let lineY = nameY + 0.5;
  if (empresa.razaoSocial) {
    const rSocialLines = doc.splitTextToSize(`Razão Social: ${empresa.razaoSocial}`, maxTextWidth);
    rSocialLines.forEach((line: string) => {
      doc.text(line, textStartX, lineY);
      lineY += 4;
    });
  }
  if (empresa.cnpj) {
    const cnpjLines = doc.splitTextToSize(`CNPJ: ${empresa.cnpj}`, maxTextWidth);
    cnpjLines.forEach((line: string) => {
      doc.text(line, textStartX, lineY);
      lineY += 4;
    });
  }
  if (empresa.endereco) {
    const endLines = doc.splitTextToSize(`End: ${empresa.endereco} ${empresa.cep ? `- CEP: ${empresa.cep}` : ''}`, maxTextWidth);
    endLines.forEach((line: string) => {
      doc.text(line, textStartX, lineY);
      lineY += 4;
    });
  }
  
  // E-mail e Tel na mesma linha para economizar espaço se couber
  const telEmailStr = `${empresa.telefone ? `Tel: ${empresa.telefone}` : ''}${empresa.telefone && empresa.email ? ' | ' : ''}${empresa.email ? `E-mail: ${empresa.email}` : ''}`;
  if (telEmailStr) {
    const telEmailLines = doc.splitTextToSize(telEmailStr, maxTextWidth);
    telEmailLines.forEach((line: string) => {
      doc.text(line, textStartX, lineY);
      lineY += 4;
    });
  }

  // Bloco Número Orçamento à direita
  const boxW = 50;
  const boxH = 26;
  doc.setDrawColor(203, 213, 225); // Slate 200 border
  doc.setLineWidth(0.3);
  // Removed box outline to keep PDF clean

  doc.setTextColor(30, 41, 59); // Slate 800
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('ORÇAMENTO', boxX + boxW / 2, currentY + 6, { align: 'center' });
  
  doc.setFontSize(16);
  doc.setTextColor(14, 165, 233); // Sky Blue code number
  doc.text(`Nº ${orcamento.numero}`, boxX + boxW / 2, currentY + 14.5, { align: 'center' });

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139); // Slate 500
  doc.text(`Data: ${formatarData(orcamento.dataCriacao)}`, boxX + boxW / 2, currentY + 20, { align: 'center' });

  // QR Code de WhatsApp da Empresa (Fale Conosco) - Escala Reduzida (no box outline)
  let rightSideHeight = 24;
  const rawPhone = empresa.telefone || '';
  const cleanPhone = rawPhone.replace(/\D/g, '');
  if (cleanPhone) {
    try {
      const qr = qrcode(0, 'M');
      let waUrl = `https://wa.me/55${cleanPhone}`;
      if (cleanPhone.startsWith('55') || cleanPhone.length > 11) {
        waUrl = `https://wa.me/${cleanPhone}`;
      }
      
      // Adiciona mensagem automática se desejado
      const encodedMsg = encodeURIComponent(`Olá, gostaria de falar sobre o Orçamento Nº ${orcamento.numero}`);
      waUrl += `?text=${encodedMsg}`;
      
      qr.addData(waUrl);
      qr.make();
      const qrDataUrl = qr.createDataURL(3, 1);
      
      // Removed external QR box outline for clean styling
      
      // Desenha textos no lado esquerdo da caixinha do QR
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(30, 41, 59);
      doc.text('FALE CONOSCO', boxX + 3.5, currentY + 28);
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(6);
      doc.setTextColor(14, 165, 233); // Sky Blue
      doc.text('WHATSAPP', boxX + 3.5, currentY + 31.5);
      
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(5);
      doc.setTextColor(100, 116, 139);
      doc.text('Aponte a câmera para o QR', boxX + 3.5, currentY + 35);
      
      // Adiciona o QR Code com escala reduzida (11x11 em vez de 18x18)
      doc.addImage(qrDataUrl, 'PNG', boxX + 36, currentY + 25.5, 12, 12);
      
      rightSideHeight = 41;
    } catch (e) {
      console.error('Erro ao gerar QR Code WhatsApp no Orçamento:', e);
    }
  }

  currentY = Math.max(currentY + logoHeight + 4, lineY + 5, currentY + rightSideHeight + 4);

  // Espaçador / Divisória
  doc.setDrawColor(226, 232, 240); // Slate 200
  doc.setLineWidth(0.2);
  doc.line(marginX, currentY, pageWidth - marginX, currentY);
  currentY += 5;

  // 2. DADOS DO CLIENTE (Clean Layout - No info boxes, aligned to marginX)
  checkSpace(32);
  
  // Section Header
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59); // Slate 800
  doc.text('DADOS DO CLIENTE', marginX, currentY + 4);

  // Nome e Documento do cliente
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42); // Slate 900
  doc.setFont('Helvetica', 'bold');
  doc.text(orcamento.clienteNome, marginX, currentY + 11);

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105); // Slate 600
  
  // Coluna 1 do Cliente (Documento e Email)
  doc.text(`CPF/CNPJ: ${orcamento.clienteDocumento || 'Não informado'}`, marginX, currentY + 16);
  doc.text(`E-mail: ${orcamento.clienteEmail || 'Não informado'}`, marginX, currentY + 21);
  doc.text(`Endereço: ${orcamento.clienteEndereco || 'Não informado'}`, marginX, currentY + 26);

  // Telefone em formato texto na coluna do lado (X = 110)
  doc.text(`Tel/WhatsApp: ${orcamento.clienteTelefone || 'Não informado'}`, marginX + 110, currentY + 16);

  // QR Code do Cliente removed as per requirement: only appears in OS PDF.

  currentY += 32;

  // 3. TABELA DE ITENS (Produtos / Serviços)
  checkSpace(25);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59); // Slate 800
  doc.text('PRODUTOS E SERVIÇOS DETALHADOS', marginX, currentY);
  currentY += 4.5;

  // Cabeçalho da tabela de itens
  const colItemW = 8;
  const colDescrW = 92;
  const colCondW = 20;
  const colQtdW = 15;
  const colVlrUnitW = 22;
  const colVlrTotW = 23;

  const tableHeaderX = marginX;
  doc.setFillColor(30, 41, 59); // Slate 800 (Fundo moderno institucional)
  doc.rect(tableHeaderX, currentY, contentWidth, 7.5, 'F');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);

  let currentX = tableHeaderX;
  doc.text('#', currentX + colItemW / 2, currentY + 5, { align: 'center' });
  currentX += colItemW;
  doc.text('Descrição do Produto / Serviço', currentX + 3, currentY + 5);
  currentX += colDescrW;
  doc.text('Condição', currentX + colCondW / 2, currentY + 5, { align: 'center' });
  currentX += colCondW;
  doc.text('Qtd', currentX + colQtdW / 2, currentY + 5, { align: 'center' });
  currentX += colQtdW;
  doc.text('V. Unitário', currentX + colVlrUnitW - 3, currentY + 5, { align: 'right' });
  currentX += colVlrUnitW;
  doc.text('Total', currentX + colVlrTotW - 3, currentY + 5, { align: 'right' });

  currentY += 7.5;
  doc.setFont('Helvetica', 'normal');

  // Desenha cada linha do item
  orcamento.items.forEach((item, index) => {
    // Split name and details to fit colDescrW (92mm). Let's use 85mm to leave a safe margin.
    const maxTextWidth = 85;
    const nomeLines = doc.splitTextToSize(item.nome, maxTextWidth);
    
    const isService = item.tipo === 'Servico' || item.ncm === '9901.12.00';
    const detailsStr = `${item.marca ? `Marca: ${item.marca}` : ''}${item.marca && item.modelo ? ' | ' : ''}${item.modelo ? `Modelo: ${item.modelo}` : ''}${item.ncm && !isService ? ` | NCM: ${item.ncm}` : ''} | Valor: ${item.precoUnitario.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`;
    const detailsLines = doc.splitTextToSize(detailsStr || 'Sem especificações específicas', maxTextWidth);
    
    // Dynamic height calculation
    const nameLineCount = nomeLines.length;
    const detailsLineCount = detailsLines.length;
    
    // Base row height of 10.5 for single-line, otherwise adjust dynamically
    const rowHeight = Math.max(10.5, 4 + (nameLineCount * 3.5) + (detailsLineCount * 3.0) + 2.0);
    checkSpace(rowHeight);

    // Borda fina embaixo de cada item
    doc.setDrawColor(241, 245, 249); // Slate 100
    doc.setLineWidth(0.3);
    doc.line(marginX, currentY + rowHeight, marginX + contentWidth, currentY + rowHeight);

    // Center aligned Y coordinate for other single-line columns
    const centerY = currentY + (rowHeight / 2) + 1.0;

    let drawX = marginX;
    
    // Numeração do item
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59); // Slate 800
    doc.text(String(index + 1), drawX + colItemW / 2, centerY, { align: 'center' });
    drawX += colItemW;

    // Nome (bold, split into lines)
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    let textY = currentY + 4;
    nomeLines.forEach((line: string) => {
      doc.text(line, drawX + 3, textY);
      textY += 3.5;
    });

    // Details (normal, split into lines)
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139); // Slate 500
    textY += 0.5; // spacing between name and details
    detailsLines.forEach((line: string) => {
      doc.text(line, drawX + 3, textY);
      textY += 3.0;
    });
    
    drawX += colDescrW;

    // Condição
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    doc.text(item.condicao || 'N/A', drawX + colCondW / 2, centerY, { align: 'center' });
    drawX += colCondW;

    // Quantidade
    doc.text(String(item.quantidade), drawX + colQtdW / 2, centerY, { align: 'center' });
    drawX += colQtdW;

    // V. Unitário
    doc.text(formatarMoeda(item.precoUnitario), drawX + colVlrUnitW - 3, centerY, { align: 'right' });
    drawX += colVlrUnitW;

    // V. Total
    doc.setFont('Helvetica', 'bold');
    doc.text(formatarMoeda(item.quantidade * item.precoUnitario), drawX + colVlrTotW - 3, centerY, { align: 'right' });

    currentY += rowHeight;
  });

  // 4. TOTAL (Resumo do valor à direita)
  checkSpace(12);
  const totalBoxW = 80; // Changed from 60 to 80 to distance the text from the numeral
  const totalBoxX = pageWidth - marginX - totalBoxW;
  
  doc.setDrawColor(203, 213, 225); // Slate 200 border
  doc.rect(totalBoxX, currentY + 2, totalBoxW, 9, 'D');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105); // Slate 600
  doc.text('TOTAL DO ORÇAMENTO:', totalBoxX + 3, currentY + 7.8);
  
  doc.setFontSize(10);
  doc.setTextColor(14, 165, 233); // Sky Blue para o preço total
  doc.text(formatarMoeda(orcamento.valorTotal), totalBoxX + totalBoxW - 3, currentY + 7.8, { align: 'right' });

  currentY += 16;

  // 5. CONDIÇÕES, GARANTIA & OBSERVAÇÕES
  const rawObs = orcamento.observacoes || 'Nenhuma observação informada.';
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  const splitObs = doc.splitTextToSize(rawObs, contentWidth - 10); // 10mm padding inside box
  
  // Basic info panel: 14mm height. Spacing: 5mm. Header: 5mm.
  // Observations block height is number of lines * 4 + 10mm padding
  const obsBlockHeight = Math.max(16, (splitObs.length * 4) + 10);
  const totalNeededHeight = 35 + obsBlockHeight;

  checkSpace(totalNeededHeight);

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59); // Slate 800
  doc.text('CONDIÇÕES E TERMOS COMERCIAIS', marginX, currentY);
  currentY += 4;

  // Clean Layout - No conditions box border
  const condBoxH = 14;

  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);

  // Garantia e Prazo de Execução lado a lado
  doc.setFont('Helvetica', 'bold');
  doc.text('Prazo de Garantia:', marginX, currentY + 5);
  doc.setFont('Helvetica', 'normal');
  doc.text(orcamento.tempoGarantia || 'Não informado', marginX + 28, currentY + 5);

  doc.setFont('Helvetica', 'bold');
  doc.text('Tempo de Execução:', marginX + 90, currentY + 5);
  doc.setFont('Helvetica', 'normal');
  doc.text(orcamento.tempoExecucao || 'Imediato', marginX + 122, currentY + 5);

  // Forma de pagamento
  doc.setFont('Helvetica', 'bold');
  doc.text('Condições de Pagamento:', marginX, currentY + 10);
  doc.setFont('Helvetica', 'normal');
  doc.text(orcamento.condicoesPagamento || 'A combinar', marginX + 37, currentY + 10);

  currentY += condBoxH + 5;

  // Bloco de Diagnóstico / Observações do Equipamento
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text('OBSERVAÇÕES DO EQUIPAMENTO / DETALHES DE SERVIÇO', marginX, currentY);
  currentY += 3.5;

  // Clean Layout - No diagnostic box border, standard text flow
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85); // Slate 700 for elegant readability

  let obsLineY = currentY + 5;
  splitObs.forEach((line: string) => {
    doc.text(line, marginX, obsLineY);
    obsLineY += 4.2;
  });

  currentY += obsBlockHeight + 10;

  // 6. BLOCOS DE ASSINATURA (Sincronizado e centralizado ao rodapé)
  checkSpace(36);

  const signatureW = 70;
  const signatureLineY = currentY + 12;
  
  // Assinatura Prestador (Emitente)
  const providerX = marginX + 10;
  doc.setDrawColor(148, 163, 184); // Slate 400 line
  doc.setLineWidth(0.4);
  doc.line(providerX, signatureLineY, providerX + signatureW, signatureLineY);
  
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);
  doc.text(empresa.nomeFantasia || 'Prestador de Serviços', providerX + signatureW / 2, signatureLineY + 4, { align: 'center' });
  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('Responsável Técnico', providerX + signatureW / 2, signatureLineY + 7.5, { align: 'center' });

  // Assinatura Cliente
  const clientX = pageWidth - marginX - signatureW - 10;
  doc.line(clientX, signatureLineY, clientX + signatureW, signatureLineY);

  doc.setFont('Helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(orcamento.clienteNome, clientX + signatureW / 2, signatureLineY + 4, { align: 'center' });
  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('Cliente', clientX + signatureW / 2, signatureLineY + 7.5, { align: 'center' });

  // Rodapé decorativo com link do App
  currentY += 26;
  checkSpace(10);
  
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('Este documento é uma proposta comercial de prestação de serviços/venda gerada digitalmente.', pageWidth / 2, pageHeight - 10, { align: 'center' });

  return doc;
}

export function gerarOrcamentoPDF(
  orcamento: Orcamento,
  empresa: CompanySettings
): void {
  const doc = obterOrcamentoPDF(orcamento, empresa);
  const nomeArquivo = `Orcamento_${orcamento.numero}_${orcamento.clienteNome.replace(/\s+/g, '_')}.pdf`;
  doc.save(nomeArquivo);
}
