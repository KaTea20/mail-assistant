// Lệnh tuỳ biến dùng chung cho mọi spec

// Mở ứng dụng; extraData (tuỳ chọn) là đoạn JS nối thêm vào data.js để mô phỏng email mới
Cypress.Commands.add('openApp', (extraData) => {
  if (extraData) {
    cy.intercept('GET', '**/data.js', (req) => {
      delete req.headers['if-none-match'];
      delete req.headers['if-modified-since'];
      req.continue((res) => { res.body = res.body + '\n' + extraData; });
    });
  }
  cy.visit('/index.html');
  cy.get('#list .mail').should('have.length.at.least', 1);
});

// Gửi một yêu cầu cho agent, trả về nội dung tin nhắn cuối cùng
Cypress.Commands.add('ask', (text) => {
  cy.get('#draft').invoke('val', text);
  cy.get('#ask').submit();
  cy.wait(650);
  cy.get('#msgs .msg').last().invoke('text');
});

Cypress.Commands.add('search', (q) => { cy.get('#search').invoke('val', q).trigger('input'); });
Cypress.Commands.add('clearSearch', () => { cy.get('#search').invoke('val', '').trigger('input'); });

Cypress.Commands.add('openMail', (subjectPart) => {
  cy.clearSearch();
  cy.contains('#list .mail', subjectPart).click();
});

// Bản sao dữ liệu email hiện tại của ứng dụng
Cypress.Commands.add('emails', () => cy.window().then(w => JSON.parse(JSON.stringify(w.EMAILS))));
Cypress.Commands.add('snapshot', () => cy.window().then(w => JSON.stringify(w.EMAILS)));
