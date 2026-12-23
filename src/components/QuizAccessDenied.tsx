import {Button, Card, Stack, Typography} from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';
import {useNavigate} from 'react-router';

interface QuizAccessDeniedProps {
    title: string;
    description: string;
}

export const QuizAccessDenied = ({title, description}: QuizAccessDeniedProps) => {
    const navigate = useNavigate();

    return (
        <Card variant="outlined" sx={{p: 5, textAlign: 'center'}}>
            <Stack spacing={2} alignItems="center" sx={{maxWidth: 480, mx: 'auto'}}>
                <LockIcon sx={{fontSize: 44, color: 'text.disabled'}}/>
                <Typography variant="h5" component="h2" fontWeight={700}>
                    {title}
                </Typography>
                <Typography color="text.secondary">
                    {description}
                </Typography>
                <Button variant="outlined" onClick={() => navigate('/')}>
                    На главную
                </Button>
            </Stack>
        </Card>
    );
};
