import { describe, expect, it } from 'vitest';
import { parseBulkBankPasteText } from './bulkBankParser';

describe(parseBulkBankPasteText, () => {
  it('parses full 9-column headerless CSV matching all single bank form fields', () => {
    const csv =
      '970436,VCB,"Ngân hàng TMCP Ngoại thương Việt Nam",Vietcombank,1,true,true,https://api.vietqr.io/img/VCB.png,Ngân hàng chính';
    const rows = parseBulkBankPasteText(csv);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      bankBin: '970436',
      bankCode: 'VCB',
      bankName: 'Ngân hàng TMCP Ngoại thương Việt Nam',
      shortName: 'Vietcombank',
      displayOrder: 1,
      enabled: true,
      supportsWithdrawal: true,
      logoUrl: 'https://api.vietqr.io/img/VCB.png',
      note: 'Ngân hàng chính',
    });
  });

  it('parses header-aware CSV with arbitrary column order including shortName and displayOrder', () => {
    const csv = [
      'bankBin,bankCode,bankName,shortName,displayOrder,logoUrl,enabled,supportsWithdrawal,note',
      '970415,ICB,Ngân hàng TMCP Công thương Việt Nam,VietinBank,0,https://api.vietqr.io/img/ICB.png,true,false,Tạm bảo trì',
    ].join('\n');
    const rows = parseBulkBankPasteText(csv);

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      bankBin: '970415',
      bankCode: 'ICB',
      bankName: 'Ngân hàng TMCP Công thương Việt Nam',
      shortName: 'VietinBank',
      displayOrder: 0,
      enabled: true,
      supportsWithdrawal: false,
      logoUrl: 'https://api.vietqr.io/img/ICB.png',
      note: 'Tạm bảo trì',
    });
  });

  it('stays backward-compatible with legacy 4/5-column CSV and supports JSON wrapper objects', () => {
    const legacyRows = parseBulkBankPasteText(
      '970422,MB,MB Bank,true,https://api.vietqr.io/img/MB.png',
    );
    expect(legacyRows[0]).toMatchObject({
      bankBin: '970422',
      bankCode: 'MB',
      bankName: 'MB Bank',
      shortName: 'MB',
      supportsWithdrawal: true,
      logoUrl: 'https://api.vietqr.io/img/MB.png',
    });

    const jsonRows = parseBulkBankPasteText(
      JSON.stringify({
        data: [
          {
            bin: '970407',
            code: 'TCB',
            name: 'Ngân hàng TMCP Kỹ thương Việt Nam',
            short_name: 'Techcombank',
            logo: 'https://api.vietqr.io/img/TCB.png',
            display_order: 5,
            enabled: false,
            supports_withdrawal: true,
            note: 'Chờ duyệt',
          },
        ],
      }),
    );
    expect(jsonRows).toHaveLength(1);
    expect(jsonRows[0]).toMatchObject({
      bankBin: '970407',
      bankCode: 'TCB',
      bankName: 'Ngân hàng TMCP Kỹ thương Việt Nam',
      shortName: 'Techcombank',
      logoUrl: 'https://api.vietqr.io/img/TCB.png',
      displayOrder: 5,
      enabled: false,
      supportsWithdrawal: true,
      note: 'Chờ duyệt',
    });
  });
});
