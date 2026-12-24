import {useEffect, useRef} from 'react';
import {Box} from '@mui/material';
import QRCodeStyling, {type Options} from 'qr-code-styling';

const QR_SIZE = 240;
const QR_LOGO_SRC = '/vite.svg';
const QR_COLOR = '#000000';
const QR_BADGE_SIZE = 200;
const QR_LOGO_RATIO = 0.62;

interface QuizQrCodeProps {
    value: string;
}

const createLogoBadge = (src: string): Promise<string> => {
    return new Promise((resolve, reject) => {
        const logo = new Image();
        logo.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = QR_BADGE_SIZE;
                canvas.height = QR_BADGE_SIZE;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    reject(new Error('Canvas 2D context is unavailable'));
                    return;
                }
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(QR_BADGE_SIZE / 2, QR_BADGE_SIZE / 2, QR_BADGE_SIZE / 2, 0, Math.PI * 2);
                ctx.fill();
                const logoSize = QR_BADGE_SIZE * QR_LOGO_RATIO;
                ctx.drawImage(logo, (QR_BADGE_SIZE - logoSize) / 2, (QR_BADGE_SIZE - logoSize) / 2, logoSize, logoSize);
                resolve(canvas.toDataURL('image/png'));
            } catch {
                reject(new Error('QR logo badge creation failed'));
            }
        };
        logo.onerror = () => reject(new Error('QR logo failed to load'));
        logo.src = src;
    });
};

export const QuizQrCode = ({value}: QuizQrCodeProps) => {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let cancelled = false;
        const container = containerRef.current;
        if (!container) {
            return;
        }

        const render = async () => {
            let logoBadge: string | undefined;
            try {
                logoBadge = await createLogoBadge(QR_LOGO_SRC);
            } catch {
                logoBadge = undefined;
            }
            if (cancelled) {
                return;
            }

            const options: Options = {
                width: QR_SIZE,
                height: QR_SIZE,
                type: 'svg',
                data: value,
                margin: 4,
                qrOptions: {
                    errorCorrectionLevel: 'H'
                },
                dotsOptions: {
                    type: 'extra-rounded',
                    color: QR_COLOR
                },
                cornersSquareOptions: {
                    type: 'extra-rounded',
                    color: QR_COLOR
                },
                cornersDotOptions: {
                    type: 'dot',
                    color: QR_COLOR
                },
                backgroundOptions: {
                    color: '#ffffff'
                }
            };
            if (logoBadge) {
                options.image = logoBadge;
                options.imageOptions = {
                    hideBackgroundDots: false,
                    imageSize: 0.4,
                    margin: 0
                };
            }

            const qrCode = new QRCodeStyling(options);
            qrCode.append(container);
        };

        void render().catch(() => {
        });

        return () => {
            cancelled = true;
            container.innerHTML = '';
        };
    }, [value]);

    return <Box ref={containerRef} sx={{display: 'inline-flex'}}/>;
};
