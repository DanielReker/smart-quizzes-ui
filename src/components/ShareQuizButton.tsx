import {useState} from 'react';
import {Button} from '@mui/material';
import ShareIcon from '@mui/icons-material/Share';
import {ShareQuizDialog} from './ShareQuizDialog.tsx';

interface ShareQuizButtonProps {
    quizId: string;
    quizName: string;
}

export const ShareQuizButton = ({quizId, quizName}: ShareQuizButtonProps) => {
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button variant="outlined" startIcon={<ShareIcon/>} onClick={() => setOpen(true)}>
                Поделиться
            </Button>
            <ShareQuizDialog
                open={open}
                onClose={() => setOpen(false)}
                quizId={quizId}
                quizName={quizName}
            />
        </>
    );
};
