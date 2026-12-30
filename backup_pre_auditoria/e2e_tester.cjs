const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const REPORT_PATH = path.join(__dirname, 'test_report.md');
const BASE_URL = 'http://localhost:3000';

async function runTests() {
  const browser = await chromium.launch({ 
    headless: true, // Modo headless ativado novamente pois UI não renderiza em Session 0
  });
  const context = await browser.newContext({
    recordVideo: {
      dir: './videos/',
      size: { width: 1280, height: 720 }
    }
  });
  const page = await context.newPage();

  let report = '# Relatório de Teste E2E (Crawler Automático)\n\n';
  report += `*Executado em: ${new Date().toLocaleString()}*\n\n`;
  report += 'Este relatório contém o resultado de testes iterativos simulando um humano acessando as telas, preenchendo campos e enviando formulários.\n\n';

  let logs = [];
  let pageErrors = [];

  page.on('console', msg => {
    if (msg.type() === 'error') {
      logs.push(`[CONSOLE ERROR] ${msg.text()}`);
    }
  });

  page.on('pageerror', error => {
    pageErrors.push(`[PAGE ERROR] ${error.message}`);
  });

  try {
    console.log(`Navegando para ${BASE_URL}...`);
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    report += `## Acesso Inicial: Sucesso\nO sistema carregou em ${BASE_URL}.\n\n`;

    // Extract all navigation links from the sidebar/menu
    const navLinks = await page.$$eval('a', links => 
      links.map(l => ({ href: l.href, text: l.innerText.trim() }))
           .filter(l => l.href.startsWith('http://localhost:3000'))
    );

    const uniqueLinks = [];
    const seen = new Set();
    for (const link of navLinks) {
      if (!seen.has(link.href)) {
        seen.add(link.href);
        uniqueLinks.push(link);
      }
    }

    report += `### Rotas Encontradas para Teste (${uniqueLinks.length})\n`;
    uniqueLinks.forEach(l => report += `- ${l.text || l.href}: ${l.href}\n`);
    report += '\n';

    // Iterate through all links
    for (const link of uniqueLinks) {
      console.log(`Testando rota: ${link.text} (${link.href})`);
      report += `## Testando Tela: ${link.text || 'Home'}\n`;
      report += `**URL:** ${link.href}\n\n`;

      try {
        await page.goto(link.href, { waitUntil: 'networkidle' });
        
        // Wait for potential animations
        await page.waitForTimeout(500);

        // Try to click any "Novo" or "Adicionar" buttons to open modals/forms
        const actionSelectors = [
          'button:has-text("Novo")', 
          'button:has-text("Nova")',
          'button:has-text("Adicionar")',
          'button:has-text("Cadastrar")',
          'button[title*="Novo"]',
          '.lucide-plus' // Often used in icons
        ];

        let clickedAction = false;
        for (const selector of actionSelectors) {
          try {
            const elements = await page.$$(selector);
            for (const el of elements) {
              if (await el.isVisible()) {
                await el.click();
                console.log(`  Clicou no seletor: ${selector}`);
                await page.waitForTimeout(1000); // wait for modal animation
                clickedAction = true;
                break;
              }
            }
          } catch(e) {}
          if (clickedAction) break;
        }

        // Take a screenshot of the form/modal
        const pageName = link.text.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        await page.screenshot({ path: `screenshot_${pageName}.png` });

        // Fill out inputs
        const inputs = await page.$$('input:not([type="hidden"]), textarea, select');
        let filledCount = 0;
        for (const input of inputs) {
          try {
            const isVisible = await input.isVisible();
            if (!isVisible) continue;

            const tagName = await input.evaluate(el => el.tagName.toLowerCase());
            const type = await input.evaluate(el => el.type);
            const name = await input.evaluate(el => el.name || el.id || 'desconhecido');

            if (tagName === 'input') {
              if (type === 'text' || type === 'email' || type === 'search') {
                await input.fill(`Teste ${name}`);
              } else if (type === 'number') {
                await input.fill('100');
              } else if (type === 'date') {
                await input.fill('2026-10-10');
              } else if (type === 'checkbox' || type === 'radio') {
                await input.check();
              }
              filledCount++;
            } else if (tagName === 'textarea') {
              await input.fill('Texto de teste gerado pelo robô.');
              filledCount++;
            } else if (tagName === 'select') {
              const options = await input.$$eval('option', opts => opts.map(o => o.value).filter(v => v));
              if (options.length > 0) {
                await input.selectOption(options[0]);
                filledCount++;
              }
            }
          } catch(e) {
            // ignore element errors
          }
        }

        report += `- **Campos Interagidos:** ${filledCount} campos preenchidos/selecionados.\n`;

        // Try to submit forms or click "Salvar"/"Confirmar"
        const submitSelectors = [
          'button[type="submit"]',
          'button:has-text("Salvar")',
          'button:has-text("Confirmar")',
          'button:has-text("Adicionar")'
        ];

        let submitted = false;
        for (const selector of submitSelectors) {
          try {
            const elements = await page.$$(selector);
            for (const el of elements) {
              if (await el.isVisible()) {
                await el.click();
                submitted = true;
                break;
              }
            }
          } catch(e) {}
          if (submitted) break;
        }

        if (submitted) {
          report += `- **Ações de Submissão:** Formulário/Ação de salvar submetida com sucesso.\n`;
          await page.waitForTimeout(1500); // wait for toast or save action
          await page.screenshot({ path: `screenshot_after_${pageName}.png` });
        } else {
          report += `- **Ações de Submissão:** Nenhum formulário principal ou botão de salvar detectado visível após preenchimento.\n`;
        }

        // Check for specific console errors caught during this page visit
        if (logs.length > 0 || pageErrors.length > 0) {
          report += `- **⚠️ Erros Encontrados na Tela:**\n`;
          logs.forEach(err => report += `  - \`${err}\`\n`);
          pageErrors.forEach(err => report += `  - \`${err}\`\n`);
          logs = []; // clear for next page
          pageErrors = [];
        } else {
          report += `- **Status:** ✅ Sem erros no console.\n`;
        }

        report += '\n';

      } catch (err) {
        report += `- **❌ Falha Crítica ao testar a tela:** ${err.message}\n\n`;
      }
    }

  } catch (error) {
    report += `\n## ERRO FATAL NO SCRIPT\n\`\`\`\n${error.message}\n\`\`\`\n`;
  } finally {
    fs.writeFileSync(REPORT_PATH, report);
    console.log('Relatório salvo em', REPORT_PATH);
    await browser.close();
  }
}

runTests();
