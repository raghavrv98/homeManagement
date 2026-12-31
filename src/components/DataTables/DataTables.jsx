import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSortBy, useTable } from "react-table";
import { useLocation, useSearchParams } from "react-router-dom";
import {
  Tabs,
  Tab,
  Box,
  Paper,
  Button,
  TextField,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import Header from "../Header/Header.jsx";
import { API_URL } from "../../constant.js";
import { DatePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import isSameOrAfter from "dayjs/plugin/isSameOrAfter";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";
import { policyData } from "../Forms/LIC/LIC";

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

const policyMap = (policyData || []).reduce((acc, p) => {
  acc[p.policyNumber] = p;
  return acc;
}, {});

const tabLabels = [
  "Total",
  "Vegetable and Fruits",
  "milk",
  "Kirana Store",
  "Fast Food",
  "Homeneeds",
  "Petrol",
  "outing",
  "House Rent",
  "Wifi Bill",
  "Electricity Bill",
  "Gas Bill",
  "homeloan",
  "income",
  "investment",
  "lic",
  "parents",
  "Personal Expense",
  "Advitya Flat Cost",
  "Mumbai Home Setup Cost",
  "Cred Loan Repay",
  "Mumbai Misc",
  "Faridabad Misc",
];

const normalizeCategory = (str) =>
  (str || "").toLowerCase().replace(/[^a-z0-9]/g, "");

const getTargetCategoryIndex = (catName) => {
  if (!catName) return -1;
  const target = normalizeCategory(catName);

  // Exact or normalized match in tabLabels
  const exactIndex = tabLabels.findIndex(
    (t) => normalizeCategory(t) === target,
  );
  if (exactIndex !== -1) return exactIndex;

  // Specific alias mappings
  const aliasMap = {
    totalincome: "income",
    totalexpense: "Total",
    totalinvestment: "investment",
    mumbaihomeexpenses: "Total",
    faridabadhomeexpenses: "Total",
    totalprofit: "Total",
  };
  if (aliasMap[target]) {
    const aliasTarget = normalizeCategory(aliasMap[target]);
    return tabLabels.findIndex((t) => normalizeCategory(t) === aliasTarget);
  }
  return -1;
};

const DataTables = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const location = useLocation();
  const [searchParams] = useSearchParams();

  const initialCategory =
    location.state?.category || searchParams.get("category");
  const initialTabIndex = getTargetCategoryIndex(initialCategory);

  const [selectedTab, setSelectedTab] = useState(
    initialTabIndex !== -1 ? initialTabIndex : 0,
  );

  const getInitialDate = (key, fallback) => {
    const raw = location.state?.[key] || searchParams.get(key);
    if (raw && dayjs(raw).isValid()) {
      return dayjs(raw);
    }
    return fallback;
  };

  const [startDate, setStartDate] = useState(() =>
    getInitialDate("startDate", dayjs()),
  );
  const [endDate, setEndDate] = useState(() =>
    getInitialDate("endDate", dayjs()),
  );

  useEffect(() => {
    const cat = location.state?.category || searchParams.get("category");
    if (cat) {
      const idx = getTargetCategoryIndex(cat);
      if (idx !== -1) {
        setSelectedTab(idx);
      }
    }
    const sDate = location.state?.startDate || searchParams.get("startDate");
    if (sDate && dayjs(sDate).isValid()) {
      setStartDate(dayjs(sDate));
    }
    const eDate = location.state?.endDate || searchParams.get("endDate");
    if (eDate && dayjs(eDate).isValid()) {
      setEndDate(dayjs(eDate));
    }
  }, [location.state, searchParams]);

  const [apiData, setApiData] = useState([]);
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(true);
  const [editingRowIndex, setEditingRowIndex] = useState(null);
  const [editedData, setEditedData] = useState({});
  const [investmentTypeFilter, setInvestmentTypeFilter] = useState("All");
  const currentTab = tabLabels[selectedTab];

  const saveData = useRef({ ...editedData });

  const fetchData = async () => {
    try {
      const response = await fetch(`${API_URL}/users/raghav`);
      const result = await response.json();
      if (response.ok) {
        const newApiData = {
          "Vegetable and Fruits": result.data[0]?.money?.vegetablesFruits,
          "Kirana Store": result.data[0]?.money?.kiranaStore,
          "Fast Food": result.data[0]?.money?.fastFood,
          milk: result.data[0]?.money?.milk,
          Homeneeds: result.data[0]?.money?.homeNeeds,
          Petrol: result.data[0]?.money?.petrol,
          outing: result.data[0]?.money?.outing,
          "House Rent": result.data[0]?.money?.houseRent,
          "Wifi Bill": result.data[0]?.money?.wifi,
          "Electricity Bill": result.data[0]?.money?.electricity,
          "Gas Bill": result.data[0]?.money?.gas,
          homeloan: result.data[0]?.money?.homeloan,
          income: result.data[0]?.money?.income,
          investment: result.data[0]?.money?.investment,
          lic: result.data[0]?.money?.lic,
          parents: result.data[0]?.money?.parents,
          "Personal Expense": result.data[0]?.money?.personalExpense,
          "Advitya Flat Cost": result.data[0]?.money?.advityaFlatCost,
          "Mumbai Home Setup Cost": result.data[0]?.money?.mumbaiHomeSetupCost,
          "Cred Loan Repay": result.data[0]?.money?.credLoanRepay,
          "Mumbai Misc": result.data[0]?.money?.mumbaiMisc,
          "Faridabad Misc": result.data[0]?.money?.faridabadMisc,
        };
        setApiData(newApiData);
        setLoading(false);
      } else {
        setApiError(result.msg || "Failed to fetch data");
      }
    } catch (error) {
      alert(apiError || error.message);
      console.error("Error fetching data:", error);
      setApiError("An error occurred: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [apiError, loading]);

  const data = useMemo(() => {
    if (!apiData) return [];

    let raw = [];

    if (currentTab === "Total") {
      Object.values(apiData).forEach((arr) => {
        if (Array.isArray(arr)) raw = raw.concat(arr);
      });
    } else {
      raw = apiData[currentTab] || [];
    }

    let processed = raw;
    if (currentTab === "lic") {
      processed = raw.map((item) => ({
        ...item,
        memberName:
          item.memberName || policyMap[item.policyNumber]?.memberName || "-",
      }));
    }

    if (currentTab === "investment" && investmentTypeFilter !== "All") {
      processed = processed.filter(
        (item) => item.type === investmentTypeFilter,
      );
    }

    if (!startDate && !endDate) return processed;

    return processed.filter((item) => {
      const itemDate = dayjs(item.timestamp);
      if (!itemDate.isValid()) return false;

      const isAfterStart = startDate
        ? itemDate.isSameOrAfter(dayjs(startDate).startOf("day"))
        : true;
      const isBeforeEnd = endDate
        ? itemDate.isSameOrBefore(dayjs(endDate).endOf("day"))
        : true;

      return isAfterStart && isBeforeEnd;
    });
  }, [apiData, currentTab, startDate, endDate, investmentTypeFilter]);

  const handleEdit = (i) => {
    setEditingRowIndex(i);
    setEditedData({ ...data[i] });
  };

  const handleCancel = () => {
    setEditingRowIndex(null);
    setEditedData({});
  };

  const getCategoryKeyFromLabel = (label) => {
    const map = {
      "Vegetable and Fruits": "vegetablesFruits",
      milk: "milk",
      "Kirana Store": "kiranaStore",
      "Fast Food": "fastFood",
      Homeneeds: "homeNeeds",
      Petrol: "petrol",
      outing: "outing",
      "House Rent": "houseRent",
      "Wifi Bill": "wifi",
      "Electricity Bill": "electricity",
      "Gas Bill": "gas",
      homeloan: "homeloan",
      income: "income",
      investment: "investment",
      lic: "lic",
      parents: "parents",
      "Personal Expense": "personalExpense",
      "Advitya Flat Cost": "advityaFlatCost",
      "Mumbai Home Setup Cost": "mumbaiHomeSetupCost",
      "Cred Loan Repay": "credLoanRepay",
      "Mumbai Misc": "mumbaiMisc",
      "Faridabad Misc": "faridabadMisc",
    };
    return map[label] || "";
  };

  const onChangeEditHandler = (e, key) => {
    setEditedData((prev) => {
      const updated = { ...prev, [key]: e.target.value };
      saveData.current = updated;
      return updated;
    });
  };

  const handleSave = async () => {
    try {
      const category = getCategoryKeyFromLabel(currentTab);
      const response = await fetch(
        `${API_URL}/user/raghav/${category}/${saveData?.current?._id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(saveData?.current),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.msg);
      alert("Entry updated successfully");
      fetchData();
    } catch (error) {
      console.error("Error updating entry:", error);
      alert("Failed to update entry");
    }
    setEditingRowIndex(null);
    setEditedData({});
  };

  const handleDelete = async (index) => {
    const entryId = data[index]._id;
    if (!window.confirm("Are you sure you want to delete this entry?")) return;

    try {
      const category = getCategoryKeyFromLabel(currentTab);
      const response = await fetch(
        `${API_URL}/user/raghav/${category}/${entryId}`,
        { method: "DELETE" },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.msg);
      alert("Entry deleted successfully");
      fetchData();
    } catch (error) {
      console.error("Error deleting entry:", error);
      alert("Failed to delete entry");
    }
  };

  const formatTimestamp = (iso) => {
    const date = new Date(iso);
    const day = date.getDate();
    const month = date.toLocaleString("en-US", { month: "long" });
    const year = date.getFullYear();
    let hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, "0");
    const ampm = hours >= 12 ? "pm" : "am";
    hours = hours % 12 || 12;
    return `${day} ${month} ${year} ${hours}:${minutes} ${ampm}`;
  };

  const formatDate = (iso) => {
    if (!iso) return "-";
    const date = new Date(iso);
    if (isNaN(date.getTime())) return iso;
    const day = date.getDate();
    const month = date.toLocaleString("en-US", { month: "long" });
    const year = date.getFullYear();
    return `${day} ${month} ${year}`;
  };

  const formatINR = (value) =>
    Number(value).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    });

  const totals = useMemo(() => {
    const total = {};
    if (data.length === 0) return total;
    Object.keys(data[0]).forEach((key) => {
      if (
        key === "timestamp" ||
        key === "maturityDate" ||
        key === "policyNumber" ||
        key === "memberName"
      ) {
        total[key] = "";
        return;
      }
      total[key] = data.reduce((sum, item) => {
        const val = item[key];
        return typeof val === "number" ? sum + val : "";
      }, 0);
    });

    // Compute totals for the two investment computed columns
    if (currentTab === "investment") {
      total["invested"] = data.reduce((sum, row) => {
        const cost = Number(row.cost) || 0;
        const isWithdraw = row.transactionType === "Withdraw" || cost < 0;
        return sum + (isWithdraw ? 0 : cost);
      }, 0);
      total["withdrawn"] = data.reduce((sum, row) => {
        const cost = Number(row.cost) || 0;
        const isWithdraw = row.transactionType === "Withdraw" || cost < 0;
        return sum + (isWithdraw ? Math.abs(cost) : 0);
      }, 0);
    }

    return total;
  }, [data, currentTab]);

  const columns = useMemo(() => {
    if (!data.length) return [];
    let keys = Object.keys(data[0]).filter((key) => key !== "_id");

    if (currentTab === "lic") {
      if (!keys.includes("memberName")) {
        const pIdx = keys.indexOf("policyNumber");
        if (pIdx !== -1) {
          keys.splice(pIdx + 1, 0, "memberName");
        } else {
          keys.unshift("memberName");
        }
      }
    }

    const formatHeader = (key) => {
      const headerMap = {
        policyNumber: "Policy Number",
        memberName: "Member Name",
        cost: "Cost",
        maturityDate: "Maturity Date",
        maturityAmount: "Maturity Amount",
        timestamp: "Date & Time",
      };
      return headerMap[key] || key.charAt(0).toUpperCase() + key.slice(1);
    };

    const calculateYearsLeft = (maturityDate) => {
      if (!maturityDate) return "-";
      const maturity = dayjs(maturityDate);
      if (!maturity.isValid()) return "-";
      const now = dayjs();
      const diffMonths = maturity.diff(now, "month", true);
      if (diffMonths <= 0) return "0 years (Matured)";
      const years = (diffMonths / 12).toFixed(1);
      return `${parseFloat(years)} years`;
    };

    const colList = [
      {
        Header: "#",
        accessor: (_, i) => i + 1,
        id: "index",
      },
    ];

    keys.forEach((key) => {
      colList.push({
        Header: formatHeader(key),
        accessor: key,
        id: key,
        Cell: ({ row, value }) =>
          editingRowIndex === row.index ? (
            <TextField
              defaultValue={editedData[key] ?? ""}
              onChange={(e) => onChangeEditHandler(e, key)}
              size="small"
              fullWidth
            />
          ) : key === "maturityDate" ? (
            formatDate(value)
          ) : key === "timestamp" ? (
            formatTimestamp(value)
          ) : key === "cost" && currentTab === "investment" ? (
            <span
              className={
                Number(value) < 0
                  ? "text-rose-600 font-bold"
                  : "text-emerald-700 font-bold"
              }
            >
              {Number(value) < 0 ? "−" : ""}
              {Math.abs(Number(value)).toLocaleString("en-IN", {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 0,
              })}
            </span>
          ) : (
            (value ?? "-")
          ),
      });

      if (key === "maturityDate") {
        colList.push({
          Header: "No. of years left",
          id: "yearsLeft",
          accessor: (row) => calculateYearsLeft(row.maturityDate),
          Cell: ({ value }) => value,
        });
      }
    });

    // 💡 Investment tab: add separate Invested / Withdrawn summary columns
    // Negative cost OR transactionType="Withdraw" → Withdrawn column
    // Positive cost (or no transactionType) → Invested column
    if (currentTab === "investment") {
      colList.push({
        Header: "Invested ✅",
        id: "invested",
        accessor: (row) => {
          const cost = Number(row.cost) || 0;
          const isWithdraw = row.transactionType === "Withdraw" || cost < 0;
          return isWithdraw ? 0 : cost;
        },
        Cell: ({ value }) =>
          value > 0
            ? value.toLocaleString("en-IN", {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 0,
              })
            : "-",
      });
      colList.push({
        Header: "Withdrawn 🔴",
        id: "withdrawn",
        accessor: (row) => {
          const cost = Number(row.cost) || 0;
          const isWithdraw = row.transactionType === "Withdraw" || cost < 0;
          return isWithdraw ? Math.abs(cost) : 0;
        },
        Cell: ({ value }) =>
          value > 0
            ? value.toLocaleString("en-IN", {
                style: "currency",
                currency: "INR",
                maximumFractionDigits: 0,
              })
            : "-",
      });
    }

    colList.push({
      Header: "Actions",
      id: "actions",
      Cell: ({ row }) =>
        editingRowIndex === row.index ? (
          <Box display="flex" gap={1}>
            <Button size="small" onClick={handleSave}>
              Save
            </Button>
            <Button size="small" onClick={handleCancel}>
              Cancel
            </Button>
          </Box>
        ) : (
          <Box display="flex" gap={1}>
            <Button
              size="small"
              onClick={() => handleEdit(row.index)}
              variant="outlined"
            >
              Edit
            </Button>
            <Button
              size="small"
              onClick={() => handleDelete(row.index)}
              color="error"
              variant="outlined"
            >
              Delete
            </Button>
          </Box>
        ),
    });

    return colList;
  }, [data, editingRowIndex, currentTab]);

  const { getTableProps, getTableBodyProps, headerGroups, rows, prepareRow } =
    useTable(
      {
        columns,
        data,
        initialState: {
          sortBy: [{ id: "timestamp", desc: true }],
        },
      },
      useSortBy,
    );

  return (
    <>
      <Header
        backLink={location.state?.from || "/dashboardTab"}
        title="Data Tables"
      />
      <div className="p-4 sm:p-6 w-full">
        <Tabs
          value={selectedTab}
          onChange={(_, newValue) => setSelectedTab(newValue)}
          indicatorColor="primary"
          textColor="primary"
          variant="scrollable"
          scrollButtons="auto"
          className="mb-4 bg-white rounded-2xl p-1 border border-slate-200/80 shadow-xs"
        >
          {tabLabels.map((label, idx) => (
            <Tab
              key={idx}
              label={label}
              className="!text-xs !font-semibold !capitalize"
            />
          ))}
        </Tabs>

        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <div className="flex flex-wrap gap-3 items-center mb-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <DatePicker
              label="Start Date"
              value={startDate}
              onChange={setStartDate}
              format="DD/MM/YYYY"
              sx={{ width: isMobile ? "100%" : "auto" }}
              slotProps={{ textField: { size: "small" } }}
            />
            <DatePicker
              label="End Date"
              value={endDate}
              onChange={setEndDate}
              format="DD/MM/YYYY"
              sx={{ width: isMobile ? "100%" : "auto" }}
              slotProps={{ textField: { size: "small" } }}
            />
            <button
              type="button"
              onClick={() => [
                setStartDate(null),
                setEndDate(null),
                setInvestmentTypeFilter("All"),
              ]}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              Clear Filter
            </button>

            {currentTab === "investment" && (
              <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
                <span className="text-xs font-bold text-slate-500 mr-1">
                  Type:
                </span>
                {["All", "RD", "Mutual Fund", "Stocks", "Faridabad"].map(
                  (t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setInvestmentTypeFilter(t)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        investmentTypeFilter === t
                          ? "bg-blue-600 text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200/80"
                      }`}
                    >
                      {t}
                    </button>
                  ),
                )}
              </div>
            )}
          </div>
        </LocalizationProvider>

        <div className="overflow-x-hidden overflow-y-auto max-h-[70vh] w-full bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <table
            {...getTableProps()}
            className="w-full border-collapse text-left text-sm text-slate-700 table-fixed"
          >
            <thead>
              <tr>
                {columns.map((column) => (
                  <th
                    key={column.id}
                    className="border-b border-emerald-200 px-4 py-3 bg-emerald-50 text-emerald-900 font-bold sticky top-0 z-10 text-xs uppercase tracking-wider whitespace-normal break-words"
                  >
                    {column.id === "index"
                      ? "Total"
                      : column.id === "invested"
                        ? totals["invested"] > 0
                          ? formatINR(totals["invested"])
                          : ""
                        : column.id === "withdrawn"
                          ? totals["withdrawn"] > 0
                            ? formatINR(totals["withdrawn"])
                            : ""
                          : typeof totals[column.id] === "number"
                            ? formatINR(totals[column.id])
                            : ""}
                  </th>
                ))}
              </tr>
              {headerGroups.map((headerGroup) => (
                <tr {...headerGroup.getHeaderGroupProps()} key={headerGroup.id}>
                  {headerGroup.headers.map((column) => (
                    <th
                      {...column.getHeaderProps(column.getSortByToggleProps())}
                      key={column.id}
                      className="border-b border-slate-200 px-4 py-3 bg-slate-100 text-slate-700 font-semibold cursor-pointer hover:bg-slate-200/80 transition-colors select-none text-xs tracking-wider whitespace-normal break-words"
                    >
                      {column.render("Header")}
                      {column.isSorted
                        ? column.isSortedDesc
                          ? " 🔽"
                          : " 🔼"
                        : ""}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody {...getTableBodyProps()}>
              {loading ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="text-center py-16 text-slate-400 font-medium text-base"
                  >
                    Loading...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="text-center py-16 text-slate-400 font-medium text-base"
                  >
                    No data
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  prepareRow(row);
                  return (
                    <tr
                      {...row.getRowProps()}
                      key={row.id}
                      className="border-b border-slate-100 hover:bg-indigo-50/40 transition-colors even:bg-slate-50/50"
                    >
                      {row.cells.map((cell) => (
                        <td
                          {...cell.getCellProps()}
                          key={cell.column.id}
                          className="px-4 py-2.5 border-r border-slate-100 last:border-r-0 whitespace-normal break-words text-xs text-slate-700 max-w-[180px] align-top"
                        >
                          {cell.render("Cell")}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default DataTables;
