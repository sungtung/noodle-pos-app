import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const webhookUrl = `${origin}/api/payment-webhook`;

  const macroConfig = {
    m_name: 'NoodlePOS AutoPay',
    m_description: 'ส่งแจ้งเตือนเงินเข้าจาก LINE / ธนาคาร ไปปิดบิล NoodlePOS อัตโนมัติ',
    m_category: 'NoodlePOS',
    m_enabled: true,
    m_triggerList: [
      {
        m_classType: 'NotificationTrigger',
        m_option: 0,
        m_applicationNameList: ['LINE', 'K PLUS', 'SCB EASY', 'Krungthai NEXT', 'ถุงเงิน'],
        m_packageNameList: [
          'jp.naver.line.android',
          'com.kasikorn.retail.mbanking.wap',
          'com.scb.phone',
          'ktbcs.netbank',
          'com.ktb.tungngern',
        ],
        m_textContent: 'เงินเข้า',
        m_exactMatch: false,
        m_excludes: false,
        m_ignoreOngoing: true,
      },
    ],
    m_actionList: [
      {
        m_classType: 'HttpRequestAction',
        m_requestConfig: {
          method: 'POST',
          url: webhookUrl,
          contentType: 'application/json',
          contentBodySource: 0,
          contentBodyText: JSON.stringify({
            title: '{not_title}',
            text: '{notification}',
          }),
          requestTimeOutSeconds: 15,
          followRedirects: true,
          allowAnyCertificate: false,
        },
      },
    ],
    m_constraintList: [],
    m_isOrCondition: false,
  };

  return new NextResponse(JSON.stringify(macroConfig, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="NoodlePOS_AutoPay.macro"',
      'Cache-Control': 'no-store',
    },
  });
}
