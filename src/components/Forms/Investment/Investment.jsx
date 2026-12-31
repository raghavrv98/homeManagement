import {
  Button,
  TextField,
  Typography,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  FormHelperText,
} from "@mui/material";
import React, { useState, useEffect, useMemo } from "react";
import dayjs from "dayjs";
import Header from "../../Header/Header";
import { API_URL } from "../../../constant";

const getCurrentDateTimeLocal = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate(),
  )}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
};

const investmentTypes = ["Faridabad", "Mutual Fund", "RD", "Stocks"];
const transactionTypes = ["Invest", "Withdraw"];
const filterOptions = ["All", "RD", "Mutual Fund", "Stocks", "Faridabad"];

const formatINR = (value) =>
  Number(value).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

const formatTimestamp = (iso) => {
  if (!iso) return "-";
  const date = new Date(iso);
  if (isNaN(date.getTime())) return String(iso);
  return dayjs(date).format("DD MMM YYYY hh:mm A");
};

const Investment = () => {
  const now = getCurrentDateTimeLocal();

  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [investments, setInvestments] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState("All");

  const [formData, setFormData] = useState({
    type: "",
    transactionType: "Invest",
    cost: "",
    timestamp: now,
  });
  const [error, setError] = useState({
    type: "",
    transactionType: "",
    cost: "",
  });

  const fetchInvestments = async () => {
    try {
      setDataLoading(true);
      const response = await fetch(`${API_URL}/users/raghav`);
      const result = await response.json();
      if (response.ok) {
        const list = result.data?.[0]?.money?.investment || [];
        const sorted = [...list].sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        );
        setInvestments(sorted);
      }
    } catch (err) {
      console.error("Failed to fetch investments:", err);
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    fetchInvestments();
  }, []);

  const validate = () => {
    let valid = true;
    const newError = { type: "", transactionType: "", cost: "" };

    if (!formData.type.trim()) {
      newError.type = "Investment type is required";
      valid = false;
    }

    if (!formData.transactionType) {
      newError.transactionType = "Transaction type is required";
      valid = false;
    }

    if (!formData.cost.trim() || isNaN(Number(formData.cost))) {
      newError.cost = "Valid cost is required";
      valid = false;
    }

    setError(newError);
    return valid;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // If user changes the investment type in the form, automatically sync the filter to that type
    if (name === "type" && value) {
      setSelectedFilter(value);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (validate()) {
      setLoading(true);
      try {
        const response = await fetch(`${API_URL}/user/raghav/investment`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            type: formData.type,
            transactionType: formData.transactionType,
            cost: Number(formData.cost),
            timestamp: new Date(formData.timestamp).getTime(),
          }),
        });

        const result = await response.json();

        if (response.ok) {
          setFormData({
            type: "",
            transactionType: "Invest",
            cost: "",
            timestamp: getCurrentDateTimeLocal(),
          });
          alert("Investment saved successfully");
          fetchInvestments();
        } else {
          alert("Server error");
          console.error("Server error:", result.msg);
        }
      } catch (error) {
        alert("Network error");
        console.error("Network error:", error);
      } finally {
        setLoading(false);
      }
    }
  };

  // Filter investments according to selectedFilter ("All", "RD", "Stocks", "Mutual Fund", "Faridabad")
  const filteredInvestments = useMemo(() => {
    if (selectedFilter === "All") return investments;
    return investments.filter((item) => item.type === selectedFilter);
  }, [investments, selectedFilter]);

  // Aggregate stats for the currently selected filter
  const stats = useMemo(() => {
    let invested = 0;
    let withdrawn = 0;

    filteredInvestments.forEach((item) => {
      const cost = Number(item.cost) || 0;
      const isWithdraw = item.transactionType === "Withdraw" || cost < 0;
      if (isWithdraw) {
        withdrawn += Math.abs(cost);
      } else {
        invested += cost;
      }
    });

    const net = invested - withdrawn;
    return {
      invested,
      withdrawn,
      net,
      count: filteredInvestments.length,
    };
  }, [filteredInvestments]);

  return (
    <>
      <Header backLink="/home/money" title="Investment" />
      <div className="max-w-7xl mx-auto p-4 sm:p-6 w-full flex flex-col gap-6">
        {/* Main Grid: Form on Left/Top, Filter & Details on Right/Bottom */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Add Investment Form */}
          <div className="lg:col-span-4 bg-white p-6 sm:p-7 rounded-3xl shadow-xl border border-slate-200/80">
            <Typography
              variant="h5"
              align="center"
              gutterBottom
              className="font-extrabold text-slate-800"
            >
              Investment Entry
            </Typography>
            <p className="text-xs text-slate-500 text-center mb-4">
              Add new investment or withdrawal entry
            </p>

            <form className="flex flex-col gap-2" onSubmit={handleSubmit}>
              <FormControl
                fullWidth
                margin="normal"
                error={Boolean(error.type)}
              >
                <InputLabel id="type-label">Investment Type</InputLabel>
                <Select
                  labelId="type-label"
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  label="Investment Type"
                >
                  {investmentTypes.map((option) => (
                    <MenuItem key={option} value={option}>
                      {option}
                    </MenuItem>
                  ))}
                </Select>
                <FormHelperText>{error.type}</FormHelperText>
              </FormControl>

              {/* Transaction Type: Invest or Withdraw */}
              <FormControl
                fullWidth
                margin="normal"
                error={Boolean(error.transactionType)}
              >
                <InputLabel id="transaction-type-label">
                  Transaction Type
                </InputLabel>
                <Select
                  labelId="transaction-type-label"
                  name="transactionType"
                  value={formData.transactionType}
                  onChange={handleChange}
                  label="Transaction Type"
                >
                  {transactionTypes.map((option) => (
                    <MenuItem key={option} value={option}>
                      {option}
                    </MenuItem>
                  ))}
                </Select>
                <FormHelperText>{error.transactionType}</FormHelperText>
              </FormControl>

              <TextField
                label="Cost"
                name="cost"
                value={formData.cost}
                onChange={handleChange}
                variant="outlined"
                error={Boolean(error.cost)}
                helperText={error.cost}
                fullWidth
                margin="normal"
              />

              <TextField
                label="Date & Time"
                type="datetime-local"
                name="timestamp"
                value={formData.timestamp}
                onChange={handleChange}
                variant="outlined"
                fullWidth
                margin="normal"
                inputProps={{ max: now }}
              />

              <Button
                disabled={loading}
                type="submit"
                variant="contained"
                fullWidth
                sx={{
                  mt: 2,
                  py: 1.2,
                  fontWeight: "bold",
                  textTransform: "none",
                  borderRadius: "12px",
                }}
              >
                {loading ? "Saving..." : "Add Investment"}
              </Button>
            </form>
          </div>

          {/* RIGHT: Investment Filter & Details View */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            {/* Filter Bar with Type Buttons */}
            <div className="bg-white p-4 sm:p-5 rounded-3xl shadow-sm border border-slate-200/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  Filter by Investment Type
                </span>
                <span className="text-sm font-extrabold text-slate-800">
                  {selectedFilter === "All"
                    ? "All Investments"
                    : `${selectedFilter} Details`}
                </span>
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap gap-2 items-center">
                {filterOptions.map((option) => {
                  const isActive = selectedFilter === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setSelectedFilter(option)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isActive
                          ? "bg-blue-600 text-white shadow-md shadow-blue-500/20 scale-105"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200/80"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Summary Cards for Selected Filter */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                  Total Invested
                </span>
                <div className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">
                  {formatINR(stats.invested)}
                </div>
                <span className="text-[10px] text-slate-400 mt-1">
                  {selectedFilter} deposits
                </span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
                  Total Withdrawn
                </span>
                <div className="text-xl sm:text-2xl font-black text-rose-700 mt-1">
                  {formatINR(stats.withdrawn)}
                </div>
                <span className="text-[10px] text-slate-400 mt-1">
                  {selectedFilter} withdrawals
                </span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                    Net Investment
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {stats.count} entries
                  </span>
                </div>
                <div
                  className={`text-xl sm:text-2xl font-black mt-1 ${
                    stats.net >= 0 ? "text-indigo-700" : "text-rose-600"
                  }`}
                >
                  {stats.net >= 0 ? "+" : ""}
                  {formatINR(stats.net)}
                </div>
                <span className="text-[10px] text-slate-400 mt-1">
                  Current holding value
                </span>
              </div>
            </div>

            {/* Details Table for Selected Filter */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
              <div className="px-5 py-3.5 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-extrabold text-sm text-slate-800">
                  {selectedFilter === "All"
                    ? "All Investment Records"
                    : `${selectedFilter} Records`}
                </h3>
                <span className="text-xs font-semibold text-slate-500">
                  Showing {filteredInvestments.length}{" "}
                  {filteredInvestments.length === 1 ? "entry" : "entries"}
                </span>
              </div>

              <div className="overflow-x-hidden overflow-y-auto max-h-[460px] w-full">
                <table className="w-full border-collapse text-left text-sm text-slate-700 table-fixed">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="px-4 py-3 text-slate-600 font-bold text-xs uppercase tracking-wider w-12 text-center">
                        #
                      </th>
                      <th className="px-4 py-3 text-slate-600 font-bold text-xs uppercase tracking-wider w-36">
                        Date & Time
                      </th>
                      <th className="px-4 py-3 text-slate-600 font-bold text-xs uppercase tracking-wider w-28">
                        Type
                      </th>
                      <th className="px-4 py-3 text-slate-600 font-bold text-xs uppercase tracking-wider w-28">
                        Action
                      </th>
                      <th className="px-4 py-3 text-slate-600 font-bold text-xs uppercase tracking-wider text-right">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {dataLoading ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="text-center py-12 text-slate-400 text-xs"
                        >
                          Loading {selectedFilter} details...
                        </td>
                      </tr>
                    ) : filteredInvestments.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="text-center py-12 text-slate-400 text-xs"
                        >
                          No investment details found for{" "}
                          <strong>{selectedFilter}</strong>
                        </td>
                      </tr>
                    ) : (
                      filteredInvestments.map((item, idx) => {
                        const cost = Number(item.cost) || 0;
                        const isWithdraw =
                          item.transactionType === "Withdraw" || cost < 0;
                        const absAmount = Math.abs(cost);

                        return (
                          <tr
                            key={item._id || idx}
                            className="border-b border-slate-100 hover:bg-slate-50/80 transition-colors even:bg-slate-50/30"
                          >
                            <td className="px-4 py-2.5 text-xs text-slate-400 text-center font-medium">
                              {idx + 1}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-slate-600 whitespace-normal break-words">
                              {formatTimestamp(item.timestamp)}
                            </td>
                            <td className="px-4 py-2.5 text-xs font-bold text-slate-800 whitespace-normal break-words">
                              <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200/60">
                                {item.type || "-"}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-xs whitespace-normal break-words">
                              {isWithdraw ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  🔴 Withdraw
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  ✅ Invest
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-xs font-bold text-right whitespace-normal break-words">
                              <span
                                className={
                                  isWithdraw
                                    ? "text-rose-600"
                                    : "text-emerald-700"
                                }
                              >
                                {isWithdraw ? "−" : "+"}
                                {formatINR(absAmount)}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Investment;
