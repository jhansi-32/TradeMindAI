"""
utils/lstm_model.py
PyTorch LSTM model for stock price trend forecasting.
Works on Python 3.13 — unlike TensorFlow which requires 3.11.
"""
import torch
import torch.nn as nn


class StockLSTM(nn.Module):
    """
    LSTM network: takes a 60-day sequence of technical indicators
    and predicts the average normalised price over the next 7 days.
    """
    def __init__(self, input_size: int, hidden_size: int = 128, num_layers: int = 2, dropout: float = 0.2):
        super(StockLSTM, self).__init__()
        self.hidden_size = hidden_size
        self.num_layers  = num_layers

        self.lstm = nn.LSTM(
            input_size  = input_size,
            hidden_size = hidden_size,
            num_layers  = num_layers,
            batch_first = True,
            dropout     = dropout if num_layers > 1 else 0.0,
        )
        self.dropout = nn.Dropout(dropout)
        self.fc1     = nn.Linear(hidden_size, 64)
        self.relu    = nn.ReLU()
        self.fc2     = nn.Linear(64, 1)

    def forward(self, x):
        # x shape: (batch, seq_len, input_size)
        h0 = torch.zeros(self.num_layers, x.size(0), self.hidden_size)
        c0 = torch.zeros(self.num_layers, x.size(0), self.hidden_size)
        out, _ = self.lstm(x, (h0, c0))
        out = self.dropout(out[:, -1, :])   # take last timestep
        out = self.relu(self.fc1(out))
        out = self.fc2(out)
        return out.squeeze(-1)


def save_model(model: StockLSTM, path: str):
    torch.save({
        "state_dict":  model.state_dict(),
        "input_size":  model.lstm.input_size,
        "hidden_size": model.hidden_size,
        "num_layers":  model.num_layers,
    }, path)


def load_model(path: str) -> StockLSTM:
    checkpoint = torch.load(path, map_location="cpu", weights_only=False)
    model = StockLSTM(
        input_size  = checkpoint["input_size"],
        hidden_size = checkpoint["hidden_size"],
        num_layers  = checkpoint["num_layers"],
    )
    model.load_state_dict(checkpoint["state_dict"])
    model.eval()
    return model
