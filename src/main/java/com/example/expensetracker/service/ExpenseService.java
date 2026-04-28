package com.example.expensetracker.service;

import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.example.expensetracker.model.Category;
import com.example.expensetracker.model.Expense;
import com.example.expensetracker.model.User;
import com.example.expensetracker.repository.CategoryRepository;
import com.example.expensetracker.repository.ExpenseRepository;
import com.example.expensetracker.repository.UserRepository;

@Service
public class ExpenseService {

    @Autowired
    private ExpenseRepository expenseRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    public Expense saveExpense(Expense expense) {
        if (expense.getUser() == null || expense.getUser().getId() == null) {
            throw new IllegalArgumentException("User ID is required");
        }
        if (expense.getCategory() == null || expense.getCategory().getId() == null) {
            throw new IllegalArgumentException("Category ID is required");
        }

        User user = userRepository.findById(expense.getUser().getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        Category category = categoryRepository.findById(expense.getCategory().getId())
                .orElseThrow(() -> new IllegalArgumentException("Category not found"));

        expense.setUser(user);
        expense.setCategory(category);
        expense.setType(category.getType());
        if (expense.getTitle() == null || expense.getTitle().isBlank()) {
            if (expense.getDescription() != null && !expense.getDescription().isBlank()) {
                expense.setTitle(expense.getDescription().trim());
            } else {
                expense.setTitle(category.getName());
            }
        }

        return expenseRepository.save(expense);
    }

    public List<Expense> getAllExpenses() {
        return expenseRepository.findAll();
    }

    public List<Expense> getExpensesByUser(Long userId) {
        return expenseRepository.findByUserId(userId);
    }

    public List<Expense> getExpensesByUserAndType(Long userId, Category.Type type) {
        return expenseRepository.findByUserIdAndType(userId, type);
    }

    public Optional<Expense> getExpenseById(Long id) {
        return expenseRepository.findById(id);
    }

    public void deleteExpense(Long id) {
        if (!expenseRepository.existsById(id)) {
            throw new IllegalArgumentException("Expense not found");
        }
        expenseRepository.deleteById(id);
    }
}
