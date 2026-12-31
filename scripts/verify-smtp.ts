import 'dotenv/config';
import {
  getSmtpDiagnosticStatus,
  verifySmtpConnection,
} from '../src/modules/shared/mail';

async function main(): Promise<void> {
  const status = getSmtpDiagnosticStatus();
  if (!status.configured) {
    console.error(
      JSON.stringify(
        {
          level: 'error',
          message: 'smtp_verify_not_configured',
          configured: false,
          port: status.port,
          secure: status.secure,
          authConfigured: status.authConfigured,
          missingEnv: status.missingEnv,
          detail: 'Set SMTP_HOST, MAIL_FROM (and SMTP_USER/SMTP_PASS when required) before verifying SMTP.',
        },
        null,
        2,
      ),
    );
    process.exitCode = 1;
    return;
  }

  const verifyResult = await verifySmtpConnection();
  console.log(
    JSON.stringify(
      {
        level: verifyResult.verified ? 'info' : 'error',
        message: verifyResult.verified ? 'smtp_verify_passed' : 'smtp_verify_failed',
        configured: verifyResult.configured,
        verified: verifyResult.verified,
        port: status.port,
        secure: status.secure,
        authConfigured: status.authConfigured,
        reason: verifyResult.reason,
        errorCode: verifyResult.errorCode,
      },
      null,
      2,
    ),
  );

  if (!verifyResult.verified) {
    process.exitCode = 1;
  }
}

void main();
